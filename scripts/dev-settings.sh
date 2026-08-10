# Sourced, not executed. The one place the development ports become settings.
#
#   . "$(dirname "$0")/dev-settings.sh"
#
# Reads `.env` if it exists, applies Chronicle's own defaults if it does not, and derives every
# address from that single set of numbers. Nothing downstream may state a port of its own — that is
# the whole point. `scripts/dev.sh`, `smoke.sh`, `production-reachability.sh` and
# `browser-check.mjs` all get their addresses from here, so the stack, the app and the gates cannot
# disagree about which Chronicle they mean.
#
# They disagreed once. `smoke.sh` looked for a container called `homeapp-chronicle-1` — a name left
# behind by the rename to Varde, which no longer matches anything — while the application dialled
# whatever held port 35000, on a machine where that is another repository's event store. Both were
# "configured", neither was configured to the same thing, and the app reported itself healthy the
# whole time.
#
# Every variable is overridable from the environment, so a caller can still say
# `VARDE_APP_PORT=6000 scripts/smoke.sh` for a one-off without touching `.env`.

# shellcheck disable=SC2034  # consumers use these; this file only defines them.

_dev_settings_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ -f "$_dev_settings_root/.env" ]; then
    set -a
    # shellcheck disable=SC1091
    . "$_dev_settings_root/.env"
    set +a
    VARDE_SETTINGS_SOURCE=".env"
else
    VARDE_SETTINGS_SOURCE="defaults (no .env)"
fi

COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-varde}"
export COMPOSE_PROJECT_NAME

VARDE_APP_PORT="${VARDE_APP_PORT:-5000}"
VARDE_MONGO_PORT="${VARDE_MONGO_PORT:-27017}"
VARDE_WORKBENCH_PORT="${VARDE_WORKBENCH_PORT:-8080}"
VARDE_SILO_PORT="${VARDE_SILO_PORT:-11111}"
VARDE_GATEWAY_PORT="${VARDE_GATEWAY_PORT:-30000}"
VARDE_CHRONICLE_PORT="${VARDE_CHRONICLE_PORT:-35000}"
VARDE_DASHBOARD_PORT="${VARDE_DASHBOARD_PORT:-18888}"
VARDE_OTLP_PORT="${VARDE_OTLP_PORT:-4317}"
VARDE_MONGO_DATABASE="${VARDE_MONGO_DATABASE:-Varde}"

VARDE_BASE_URL="http://localhost:${VARDE_APP_PORT}"

# The container Chronicle runs in. Derived from the compose project name rather than written down,
# which is what stops it going stale the next time something is renamed.
VARDE_CHRONICLE_CONTAINER="${COMPOSE_PROJECT_NAME}-chronicle-1"

# The two settings that decide which event store a process talks to.
#
# skipTlsValidation because the -development image serves a self-signed certificate. Note that
# `directConnection` is NOT here — it comes from appsettings.Development.json, and it is load-bearing:
# without it the driver treats this address as a seed only, asks `hello`, learns the replica-set
# member calls itself `localhost:27017`, and re-targets every later operation there, discarding the
# port set below. See .ai/rules/slice.md invariant 11.
VARDE_CHRONICLE_CONNECTION="chronicle://localhost:${VARDE_CHRONICLE_PORT}/?skipTlsValidation=true"
VARDE_MONGO_SERVER="mongodb://localhost:${VARDE_MONGO_PORT}"

unset _dev_settings_root
