#!/usr/bin/env bash
#
# deploy/deploy.sh — roll a published Varde version onto the home server.
#
#   ./deploy.sh 0.1.42                       deploy version 0.1.42
#   ./deploy.sh 0.1.41                       ROLL BACK to 0.1.41 — same command, previous tag
#
#   VARDE_HOST   ssh target, e.g. sindre@varde  (required)
#   VARDE_DIR    stack directory on the host    (default /opt/varde)
#
# This is the whole deployment tool. At this scale a Pulumi program would buy state management,
# drift detection and a preview — none of which apply to one host, one compose file and one image
# tag. What it would cost is a state store you must never lose and a passphrase you must never
# forget. So: ssh, write one line into .env, pull, up.
#
# IDEMPOTENT. Re-running with the same version pulls nothing new and `up -d` recreates nothing,
# because compose compares the resolved config and finds it unchanged. That is what makes it safe to
# run again when you are not sure whether the last run finished.
#
# PUBLISHING IS NOT DEPLOYING. .github/workflows/publish.yml only builds and pushes an image; it
# never touches this host. Rolling a version out is this deliberate act, and nothing else.
set -euo pipefail

VERSION="${1:?usage: deploy.sh <version>   e.g. ./deploy.sh 0.1.42}"
HOST="${VARDE_HOST:?set VARDE_HOST, e.g. VARDE_HOST=sindre@varde}"
DIR="${VARDE_DIR:-/opt/varde}"

echo "Deploying ${VERSION} to ${HOST}:${DIR}"

# `bash -s` with a heredoc rather than one long quoted ssh command string: the quoting stays sane,
# and `set -euo pipefail` applies on the remote side too, so a failed pull stops before `up -d`.
# `|| deploy_status=$?` rather than a bare call: `set -e` is on, so an unguarded failure would exit
# here and the rollback hint below would never print — which is the one line you want when a deploy
# has just gone wrong.
deploy_status=0
ssh "$HOST" bash -euo pipefail -s -- "$VERSION" "$DIR" <<'REMOTE' || deploy_status=$?
version="$1"
dir="$2"
cd "$dir"
mkdir -p backups

echo "currently deployed: $(grep '^VARDE_VERSION=' .env 2>/dev/null || echo 'VARDE_VERSION=<none>')"

# Pre-deploy snapshot, so "roll back to the previous tag" is genuinely safe even when the version
# being replaced migrated something. Written to a .part file first and only renamed on success —
# a truncated archive that looks like a good one is worse than no archive. Non-fatal: the very first
# deploy has no mongo running yet, and that must not block it.
ts="$(date -u +%Y%m%dT%H%M%SZ)"
if docker compose exec -T mongo mongodump --archive --gzip --quiet > "backups/pre-deploy-${ts}.archive.gz.part" 2>/dev/null; then
    mv "backups/pre-deploy-${ts}.archive.gz.part" "backups/pre-deploy-${ts}.archive.gz"
    echo "pre-deploy snapshot: backups/pre-deploy-${ts}.archive.gz"
else
    rm -f "backups/pre-deploy-${ts}.archive.gz.part"
    echo "no pre-deploy snapshot (mongo not running yet?) — continuing"
fi

# Rewrite only the VARDE_VERSION line. Truncating .env wholesale would silently drop any other
# host-local setting living there (BACKUP_RETENTION_DAYS, a Chronicle client secret), and the stack
# would come back up with defaults nobody chose.
{ grep -v '^VARDE_VERSION=' .env 2>/dev/null || true; printf 'VARDE_VERSION=%s\n' "$version"; } > .env.next
mv .env.next .env

docker compose pull
docker compose up -d --remove-orphans

# Untagged layers from previous versions only. `-a` would also remove images no container currently
# uses — which is exactly the previous version's image, the one a rollback needs to pull again.
docker image prune -f

docker compose ps

# `Up` means a process started, not that the app is serving — `home` has no healthcheck, and the
# failure this catches is a container that is running and answering nothing. Without this you find
# out when a child taps her face during dinner.
printf 'waiting for the app to answer'
ready=no
for _ in $(seq 1 45); do
    if curl -sk -o /dev/null -w '%{http_code}' https://localhost/health/ready 2>/dev/null | grep -q '^204$'; then
        ready=yes; break
    fi
    printf '.'; sleep 2
done
echo
if [ "$ready" = yes ]; then
    echo "/health/ready is 204 — Chronicle and Mongo are reachable."
else
    echo "UNHEALTHY: /health/ready never returned 204 within 90s."
    echo "  The reason is in the log, never in the response body:  docker compose logs --tail=100 home"
    exit 1
fi
REMOTE

echo
if [ "$deploy_status" -ne 0 ]; then
    echo "Deploy of ${VERSION} did NOT come up healthy."
    echo "Roll back with:  ./deploy.sh <previous-version>  — the version you replaced is printed"
    echo "as 'currently deployed' at the top of this run."
    exit "$deploy_status"
fi
echo "Deployed ${VERSION}. To roll back:  ./deploy.sh <previous-version>"
