#!/usr/bin/env bash
#
# Can a signed-out browser load the app at all, in the configuration the household will run?
#
# This gate exists because the answer was NO and nothing noticed. Outside Development, Program.cs
# installs a fallback authorization policy requiring an authenticated user of any endpoint that did
# not opt out — and of any request matching no endpoint. The static files and the SPA fallback sat
# below UseAuthorization, so a production Varde answered `GET /` with 401 and an empty body. Health
# returned 204, the containers reported Up, and the tablet showed a blank page.
#
# Every other gate here missed it by construction: the policy is installed ONLY outside Development,
# and every live run this project had ever done — 19 smoke checks, three browser sessions, every
# spec — was Development. That is the hole this closes, and the reason it is worth its own script.
#
# It needs no Docker, no Chronicle and no MongoDB. Whether the shell is served is decided by the
# HTTP pipeline before any read model is touched, so this runs anywhere the repository builds.
#
# Usage:  scripts/production-reachability.sh [port]

set -uo pipefail

PORT="${1:-5099}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BASE="http://localhost:$PORT"
LOG="$(mktemp -t varde-prod-reach)"
APP_PID=""

pass=0
fail=0
ok()   { printf '  \033[32mPASS\033[0m  %s\n' "$1"; pass=$((pass + 1)); }
bad()  { printf '  \033[31mFAIL\033[0m  %s\n' "$1"; fail=$((fail + 1)); }
note() { printf '        %s\n' "$1"; }

cleanup() {
    [ -n "$APP_PID" ] && kill "$APP_PID" 2>/dev/null
    # dotnet run spawns the app as a child, so the pid above is the launcher rather than the server.
    for p in $(lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t 2>/dev/null); do kill "$p" 2>/dev/null; done
    rm -f "$LOG"
}
trap cleanup EXIT

if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $PORT is already in use. Pass another: scripts/production-reachability.sh 5098"
    exit 2
fi

printf '\033[1mStarting Varde with ASPNETCORE_ENVIRONMENT=Production on %s\033[0m\n' "$BASE"
note "no Household__FirstAdministrator__* is set, so the D16 bootstrap does nothing"

(
    cd "$ROOT" || exit 1
    ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS="$BASE" \
    dotnet run --project Source/Varde -c Debug --no-launch-profile
) > "$LOG" 2>&1 &
APP_PID=$!

ready=0
for _ in $(seq 1 120); do
    if curl -s -o /dev/null --max-time 2 "$BASE/health/live" 2>/dev/null; then ready=1; break; fi
    sleep 2
done
if [ "$ready" -ne 1 ]; then
    echo "The app never started. Last 30 lines:"
    tail -30 "$LOG"
    exit 1
fi

status() { curl -s -o /dev/null -w '%{http_code}' --max-time 8 "$BASE$1" 2>/dev/null; }

echo
printf '\033[1mA signed-out browser can load the shell\033[0m\n'

code=$(status /)
body=$(curl -s --max-time 8 "$BASE/" 2>/dev/null)
if [ "$code" = "200" ]; then ok "GET / is 200"; else bad "GET / is $code, expected 200"; fi
# 200 is not enough on its own: a 200 carrying an error page would pass a status-only check.
if printf '%s' "$body" | grep -q 'id="root"'; then
    ok "and it is the SPA shell — the page carries #root for React to mount into"
else
    bad "GET / returned $code but no #root; this is not the application shell"
fi

# UseDefaultFiles rewrites `/` but not a deep route, so a typed URL or a restored tab takes a
# different path through the pipeline and needs the fallback to be anonymous in its own right.
for route in /house/today /parent/chores /rewards; do
    code=$(status "$route")
    if [ "$code" = "200" ]; then ok "a deep route works too: $route"
    else bad "$route is $code, expected 200 — a restored tab would land on a blank page"; fi
done

echo
printf '\033[1mThe assets the shell needs are reachable\033[0m\n'
assets=$(grep -oE '/assets/[A-Za-z0-9._-]+\.(js|css)' "$ROOT/Source/Varde/wwwroot/index.html" 2>/dev/null | sort -u)
if [ -z "$assets" ]; then
    note "no /assets/* found in wwwroot/index.html — run 'yarn build' first"
    bad "could not check the bundle"
else
    for a in $assets; do
        code=$(status "$a")
        if [ "$code" = "200" ]; then ok "$a"; else bad "$a is $code — the shell would load and stay blank"; fi
    done
fi
for a in /manifest.webmanifest /favicon.png; do
    code=$(status "$a")
    if [ "$code" = "200" ]; then ok "$a"; else bad "$a is $code"; fi
done

echo
printf '\033[1mAnd authorization still refuses what it should\033[0m\n'
note "the point is a reachable shell, never a reachable household"

# If making the shell anonymous ever leaks past the shell, these are what notice.
code=$(status "/api/rewards/queue/outstanding")
if [ "$code" = "401" ] || [ "$code" = "403" ]; then
    ok "the parent payout queue refuses a signed-out caller ($code)"
else
    bad "the payout queue answered $code to a signed-out caller — expected 401 or 403"
fi
code=$(status "/api/chores/catalog/all-chores")
if [ "$code" = "401" ] || [ "$code" = "403" ]; then
    ok "the chore catalogue refuses a signed-out caller ($code)"
else
    bad "the chore catalogue answered $code to a signed-out caller — expected 401 or 403"
fi
# The member picker is the one query that MUST answer anonymously, or nobody can ever sign in.
code=$(status "/api/identity/me")
if [ "$code" = "200" ]; then ok "/api/identity/me still answers anonymously, so sign-in can begin"
else bad "/api/identity/me is $code — the picker cannot start"; fi

echo
printf '\033[1mResult\033[0m\n'
printf '  %d passed, %d failed\n' "$pass" "$fail"
[ "$fail" -eq 0 ] || exit 1
