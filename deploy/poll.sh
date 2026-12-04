#!/bin/sh
# Pull-based deploy, run by transcendence-deploy.timer on the server.
# Asks GitHub for the newest dev commit whose CI run passed, and deploys it if it is ahead of HEAD.
# Only outbound requests: no open port, no secret in GitHub.
set -eu

REPO="${REPO:-Primoux/ft_transcendence}"
REMOTE="${REMOTE:-origin}"
BRANCH="${BRANCH:-dev}"

cd "$(dirname "$0")/.."

# Unauthenticated API: 60 requests/hour per IP, the timer uses 30.
api="https://api.github.com/repos/$REPO/actions/workflows/ci.yml/runs?branch=$BRANCH&event=push&status=success&per_page=1"
# Two steps: in a pipe, a failing curl would be hidden by jq's exit code, and `set -e` would miss it.
runs=$(curl -fsS "$api")
target=$(printf '%s' "$runs" | jq -r '.workflow_runs[0].head_sha // empty')
current=$(git rev-parse HEAD)

if [ -z "$target" ]; then
    echo "No successful CI run on $BRANCH yet"
    exit 0
fi
if [ "$target" = "$current" ]; then
    exit 0
fi

# A tracked file edited on the server would be silently mixed into the deploy.
if ! git diff --quiet HEAD; then
    echo "Tracked files are modified on the server, refusing to deploy:" >&2
    git status --short >&2
    exit 1
fi

git fetch --quiet "$REMOTE" "$BRANCH"

# Never go backwards: an older run can be the newest success when later commits failed CI.
if ! git merge-base --is-ancestor "$current" "$target"; then
    echo "$target is not ahead of the deployed $current, skipping"
    exit 0
fi

echo "Deploying $current -> $target"
git -c advice.detachedHead=false checkout --detach "$target"
make prod

# Same check as the CI smoke test, against the local nginx (the tunnel points at it).
for _ in $(seq 1 60); do
    if curl -fsS --cacert certs/cert.pem https://localhost:8443/api/health >/dev/null 2>&1; then
        echo "Deployed $target"
        exit 0
    fi
    sleep 5
done

echo "Health check failed after deploying $target" >&2
docker compose ps >&2
exit 1
