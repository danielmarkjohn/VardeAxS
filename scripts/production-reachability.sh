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

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Chronicle and Mongo addresses come from scripts/dev-settings.sh, which reads `.env`. They were
# hard-coded here, which is the same drift this whole gate exists to catch: a check pinned to one
# machine's ports silently tests nothing on any other.
# shellcheck disable=SC1091
. "$ROOT/scripts/dev-settings.sh"

# Deliberately NOT the development app port. This gate starts its own Production instance, and
# binding the port a developer already has `dev.sh run` on would either fail or, worse, test that
# instance instead of the one this script configured.
PORT="${1:-5099}"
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

# Mongo and Chronicle are pinned even though nothing here reads a read model: unpinned, the app
# dials :27017 and :35000, which on this machine belong to a different repository's compose project.
# It connects perfectly happily and nothing looks wrong, which is exactly the problem.
(
    cd "$ROOT" || exit 1
    ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS="$BASE" \
    Cratis__MongoDB__Server="$VARDE_MONGO_SERVER" \
    Cratis__MongoDB__Database="$VARDE_MONGO_DATABASE" \
    Cratis__Chronicle__ConnectionString="$VARDE_CHRONICLE_CONNECTION" \
    dotnet run --project Source/Varde -c Release --no-launch-profile
) > "$LOG" 2>&1 &
APP_PID=$!

ready=0
attempt=0
while [ "$attempt" -lt 120 ]; do
    attempt=$((attempt + 1))
    if curl -s -o /dev/null --max-time 2 "$BASE/health/live" 2>/dev/null; then ready=1; break; fi

    if ! kill -0 "$APP_PID" 2>/dev/null; then
        wait "$APP_PID"
        launcher_status=$?
        echo "The app launcher exited with status $launcher_status before the app started. Captured output:"
        cat "$LOG"
        exit 1
    fi

    sleep 2
done
if [ "$ready" -ne 1 ]; then
    echo "The app never started. Last 30 lines:"
    tail -30 "$LOG"
    exit 1
fi

status() { curl -s -o /dev/null -w '%{http_code}' --max-time 8 "$BASE$1" 2>/dev/null; }
body()   { curl -s --max-time 8 "$BASE$1" 2>/dev/null; }

# Every Arc query answers with an envelope carrying a correlationId, whatever else is in it. The SPA
# fallback answers HTML. That is the only reliable way to tell "this route is not a query" from "this
# route is a query that answered", because MapFallbackToFile serves index.html with a 200 for any
# unmatched path that has no file extension — including /api/anything. A status-only check cannot see
# the difference and would read a deleted route's 200 as a wide-open one, or an alive one as dead.
answered_with_data() { printf '%s' "$1" | grep -q 'correlationId'; }

# A route that is off the wire: either it refuses a signed-out caller, or it is not an endpoint at all
# and the SPA fallback picked it up. What it must never do is hand over a query envelope.
refuses() {
    local route="$1" what="$2" code payload
    code=$(status "$route")
    payload=$(body "$route")
    if [ "$code" = "401" ] || [ "$code" = "403" ]; then
        ok "$what refuses a signed-out caller ($code)"
    elif answered_with_data "$payload"; then
        bad "$route answered $code with query data to a signed-out caller — $what is on the wire"
    else
        ok "$what is not a route at all ($code, and no query envelope)"
    fi
}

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
printf '\033[1mAnd the helpers Arc used to publish are off the wire\033[0m\n'
note "Arc discovers a static method on a read model by its return shape, not by its accessibility,"
note "so a composition helper or a factory becomes a route with an empty roles array. These are the"
note "twelve that were moved onto static classes of their own; none of them is a query anybody asks."

refuses /api/chores/board/from                          "the chore board's card mapper"
refuses /api/chores/board/shared-work-done-today        "the shared-work lookup"
refuses /api/planning/tasks/board/from                  "the task board's entry mapper"
refuses /api/planning/tasks/board/ordered               "the task board's ordering"
refuses /api/calendar/upcoming/from                     "the upcoming list's entry mapper"
refuses /api/calendar/upcoming/compose                  "the upcoming list's composition"
refuses /api/notifications/inbox/nothing-read-yet       "the empty-receipts factory"
refuses /api/notifications/preferences/unspoken         "the unspoken-preferences factory"
refuses /api/kitchen/balancing/dinners-from             "the diary-to-registry join"
refuses /api/kitchen/calendar/compose                   "the kitchen week's composition"
refuses /api/kitchen/usually/remember                   "the remembered-dish mapper"
refuses /api/household/members/preferences/default      "the preference-defaults factory"

echo
printf '\033[1mWhile the one query that must stay open is still open\033[0m\n'
note "closing routes is easy to overshoot, and overshooting here locks the household out of its own"
note "app: nothing paints the sign-in picker and nobody can get far enough to be refused anything"

# AllowAnonymous on Member.AllMembers, on purpose — see the remarks there. It is an observable query,
# so it answers 202 with an empty envelope and delivers its rows over a websocket; curl cannot read
# the rows and must not try. The envelope is the point: if this route were ever deleted, the SPA
# fallback would answer 200 with index.html and a status-only check would call that a pass.
code=$(status "/api/household/members/listing/all-members")
payload=$(body "/api/household/members/listing/all-members")
if answered_with_data "$payload" && { [ "$code" = "200" ] || [ "$code" = "202" ]; }; then
    ok "the member listing still answers a signed-out caller ($code), so the picker can paint"
elif [ "$code" = "401" ] || [ "$code" = "403" ]; then
    bad "the member listing is $code — the sign-in screen has been locked behind sign-in"
else
    bad "the member listing answered $code with no query envelope — the picker has lost its route"
fi

echo
printf '\033[1mResult\033[0m\n'
printf '  %d passed, %d failed\n' "$pass" "$fail"
[ "$fail" -eq 0 ] || exit 1
