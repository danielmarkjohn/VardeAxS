#!/usr/bin/env bash
#
# deploy/deploy.sh — roll a published HomeApp version onto the home server.
#
#   ./deploy.sh 0.1.42                       deploy version 0.1.42
#   ./deploy.sh 0.1.41                       ROLL BACK to 0.1.41 — same command, previous tag
#
#   HOMEAPP_HOST   ssh target, e.g. sindre@varde  (required)
#   HOMEAPP_DIR    stack directory on the host    (default /opt/homeapp)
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
HOST="${HOMEAPP_HOST:?set HOMEAPP_HOST, e.g. HOMEAPP_HOST=sindre@varde}"
DIR="${HOMEAPP_DIR:-/opt/homeapp}"

echo "Deploying ${VERSION} to ${HOST}:${DIR}"

# `bash -s` with a heredoc rather than one long quoted ssh command string: the quoting stays sane,
# and `set -euo pipefail` applies on the remote side too, so a failed pull stops before `up -d`.
ssh "$HOST" bash -euo pipefail -s -- "$VERSION" "$DIR" <<'REMOTE'
version="$1"
dir="$2"
cd "$dir"
mkdir -p backups

echo "currently deployed: $(grep '^HOMEAPP_VERSION=' .env 2>/dev/null || echo 'HOMEAPP_VERSION=<none>')"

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

# Rewrite only the HOMEAPP_VERSION line. Truncating .env wholesale would silently drop any other
# host-local setting living there (BACKUP_RETENTION_DAYS, a Chronicle client secret), and the stack
# would come back up with defaults nobody chose.
{ grep -v '^HOMEAPP_VERSION=' .env 2>/dev/null || true; printf 'HOMEAPP_VERSION=%s\n' "$version"; } > .env.next
mv .env.next .env

docker compose pull
docker compose up -d --remove-orphans

# Untagged layers from previous versions only. `-a` would also remove images no container currently
# uses — which is exactly the previous version's image, the one a rollback needs to pull again.
docker image prune -f

docker compose ps
REMOTE

echo
echo "Deployed ${VERSION}. To roll back:  ./deploy.sh <previous-version>"
