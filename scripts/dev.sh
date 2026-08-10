#!/usr/bin/env bash
#
# scripts/dev.sh — bring up the development stack and run Varde against it, on whatever ports this
# machine has free.
#
#   ./scripts/dev.sh up        start Chronicle and the dashboard
#   ./scripts/dev.sh run       run the application against them (foreground)
#   ./scripts/dev.sh env       print the settings it would use, and exit
#   ./scripts/dev.sh down      stop the stack, keeping the data
#   ./scripts/dev.sh reset     stop the stack and DELETE its data, then start again
#   ./scripts/dev.sh ports     show what currently holds each configured port
#
# WHY THIS SCRIPT EXISTS, rather than `docker compose up && dotnet run`.
#
# Those two commands read their ports from different places, and when they disagree the application
# does not fail — it connects to whatever else is listening. On a machine with a second Cratis
# project that means Varde silently attaches to the other project's Chronicle and MongoDB. It
# reports itself healthy: /health/ready answers 204, React mounts, and the only symptom is a member
# picker saying "Nobody lives here yet", which reads exactly like a seeding bug. It is not one. It
# is also one seeded start away from writing this household into somebody else's database.
#
# So the ports are declared once, in `.env`, and this script derives BOTH sides from that file. The
# stack and the app cannot drift, because nothing here lets you state a port twice.
#
# bash 3.2 compatible on purpose — macOS ships 3.2, so no mapfile, no readarray, and no `timeout`.
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$PWD"

# Every port, and every address derived from one, comes from here. Nothing below states a port.
# shellcheck disable=SC1091
. "$ROOT/scripts/dev-settings.sh"

ENV_SOURCE="$VARDE_SETTINGS_SOURCE"
APP_PORT="$VARDE_APP_PORT"
MONGO_PORT="$VARDE_MONGO_PORT"
WORKBENCH_PORT="$VARDE_WORKBENCH_PORT"
SILO_PORT="$VARDE_SILO_PORT"
GATEWAY_PORT="$VARDE_GATEWAY_PORT"
CHRONICLE_PORT="$VARDE_CHRONICLE_PORT"
DASHBOARD_PORT="$VARDE_DASHBOARD_PORT"
MONGO_DATABASE="$VARDE_MONGO_DATABASE"
BASE_URL="$VARDE_BASE_URL"
CHRONICLE_CONNECTION="$VARDE_CHRONICLE_CONNECTION"
MONGO_SERVER="$VARDE_MONGO_SERVER"

show_env() {
    printf 'settings from : %s\n' "$ENV_SOURCE"
    printf 'compose project: %s   (containers are %s-chronicle-1, %s-aspire-dashboard-1)\n' \
        "$COMPOSE_PROJECT_NAME" "$COMPOSE_PROJECT_NAME" "$COMPOSE_PROJECT_NAME"
    printf '\n'
    printf '  application    %s\n' "$BASE_URL"
    printf '  chronicle gRPC %s\n' "$CHRONICLE_CONNECTION"
    printf '  mongodb        %s   database %s\n' "$MONGO_SERVER" "$MONGO_DATABASE"
    printf '  workbench      http://localhost:%s\n' "$WORKBENCH_PORT"
    printf '  dashboard      http://localhost:%s\n' "$DASHBOARD_PORT"
    printf '  orleans        silo %s, gateway %s\n' "$SILO_PORT" "$GATEWAY_PORT"
}

# Who holds a port right now, and — the part that matters — whether it is ours.
#
# A port held by another compose project is the dangerous case, so it is named rather than merely
# reported as busy. Stopping that container is never the fix: it may be a live database belonging to
# a different repository. Shift Varde's port in `.env` instead.
who_holds() {
    port="$1"
    holder="$(docker ps --format '{{.Names}}\t{{.Ports}}' 2>/dev/null \
        | grep -E "(^|[^0-9:])(0\.0\.0\.0|\[::\]):${port}->" | cut -f1 | head -1 || true)"
    if [ -n "$holder" ]; then
        project="$(docker inspect "$holder" \
            --format '{{index .Config.Labels "com.docker.compose.project"}}' 2>/dev/null || true)"
        if [ "$project" = "$COMPOSE_PROJECT_NAME" ]; then
            printf 'ours (%s)' "$holder"
        elif [ -n "$project" ]; then
            printf 'ANOTHER PROJECT: %s (%s)' "$project" "$holder"
        else
            printf 'container %s' "$holder"
        fi
        return
    fi
    if lsof -ti ":${port}" >/dev/null 2>&1; then printf 'a non-docker process'; else printf 'free'; fi
}

show_ports() {
    printf '%-16s %-8s %s\n' PORT NUMBER 'HELD BY'
    for pair in "application:$APP_PORT" "mongodb:$MONGO_PORT" "workbench:$WORKBENCH_PORT" \
                "orleans-silo:$SILO_PORT" "orleans-gateway:$GATEWAY_PORT" \
                "chronicle:$CHRONICLE_PORT" "dashboard:$DASHBOARD_PORT"; do
        printf '%-16s %-8s %s\n' "${pair%%:*}" "${pair##*:}" "$(who_holds "${pair##*:}")"
    done
    printf '\nA port held by ANOTHER PROJECT is not a reason to stop that container — it may be a\n'
    printf 'live database belonging to a different repository. Shift Varde in .env instead.\n'
}

# Wait for Chronicle to accept connections. No `timeout` on macOS, so this is a plain loop, and it
# checks the two ports the application actually dials rather than asking compose whether the
# container is "up" — a container that is running and not yet listening is the state this catches.
wait_for_stack() {
    printf 'waiting for chronicle on %s and mongodb on %s' "$CHRONICLE_PORT" "$MONGO_PORT"
    i=0
    while [ "$i" -lt 120 ]; do
        if nc -z localhost "$CHRONICLE_PORT" 2>/dev/null && nc -z localhost "$MONGO_PORT" 2>/dev/null; then
            printf ' — up after %ss\n' "$i"; return 0
        fi
        printf '.'; sleep 1; i=$((i + 1))
    done
    printf '\nchronicle did not start within 120s. Look at:  docker compose logs chronicle\n' >&2
    return 1
}

case "${1:-}" in
    env)   show_env ;;
    ports) show_ports ;;

    up)
        show_env; printf '\n'
        docker compose up -d
        wait_for_stack
        printf '\nNow:  ./scripts/dev.sh run\n'
        ;;

    down)
        # No -v: the household survives. `reset` is the one that deletes it, and it says so.
        docker compose down
        ;;

    reset)
        # -v deletes this project's volumes and nothing else, which is exactly what
        # COMPOSE_PROJECT_NAME buys. Without it the project name defaults to the directory name and
        # a rename would silently orphan the old volume.
        printf 'Deleting the %s stack AND its data.\n' "$COMPOSE_PROJECT_NAME"
        docker compose down -v
        docker compose up -d
        wait_for_stack
        printf '\nEmpty store — the Development seed will repopulate it on the next run.\n'
        ;;

    run)
        show_env; printf '\n'
        if ! nc -z localhost "$CHRONICLE_PORT" 2>/dev/null; then
            printf 'Nothing is listening on chronicle port %s. Run:  ./scripts/dev.sh up\n' \
                "$CHRONICLE_PORT" >&2
            exit 1
        fi
        export ASPNETCORE_ENVIRONMENT=Development
        export ASPNETCORE_URLS="$BASE_URL"
        export Cratis__Chronicle__ConnectionString="$CHRONICLE_CONNECTION"
        export Cratis__MongoDB__Server="$MONGO_SERVER"
        export Cratis__MongoDB__Database="$MONGO_DATABASE"
        exec dotnet run --project Source/Varde -c Debug --no-launch-profile
        ;;

    *)
        sed -n '3,12p' "$0" | sed 's/^# \{0,1\}//'
        printf '\n'
        show_env
        exit 1
        ;;
esac
