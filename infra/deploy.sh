#!/usr/bin/env bash
# Auto-deploy from GitHub: the server pulls the repo itself (nothing on GitHub can log in to the server).
# Runs every 2 minutes from the systemd timer that bootstrap-hetzner.sh installs:
#   systemctl list-timers agency-deploy     # next run
#   journalctl -u agency-deploy -n 50       # last runs
# By hand: sudo bash /opt/agency/infra/deploy.sh [--force]
#
# New commit on main → build → restart → health check. If the health check fails,
# it goes back to the last good commit and skips the bad one until a newer commit arrives.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/agency}"
BRANCH="${DEPLOY_BRANCH:-main}"
STATE_DIR=/var/lib/agency-deploy
mkdir -p "$STATE_DIR"
cd "$APP_DIR"

exec 9>"$STATE_DIR/lock"
flock -n 9 || { echo "another deploy is running"; exit 0; }

git config --global --add safe.directory "$APP_DIR" 2>/dev/null || true
git fetch -q origin "$BRANCH"
current=$(git rev-parse HEAD)
target=$(git rev-parse FETCH_HEAD)
failed=$(cat "$STATE_DIR/failed" 2>/dev/null || true)

if [ "${1:-}" != "--force" ]; then
  [ "$current" = "$target" ] && exit 0
  [ "$target" = "$failed" ] && exit 0
fi

health() {
  for _ in $(seq 1 30); do
    if docker compose exec -T core node -e "fetch('http://localhost:8080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 4
  done
  return 1
}

up() { docker compose up -d --build --remove-orphans; }

echo "==> deploy ${current:0:7} → ${target:0:7}"
git reset -q --hard "$target"
chown -R agency:agency "$APP_DIR" 2>/dev/null || true

if up && health; then
  rm -f "$STATE_DIR/failed"
  echo "$target" > "$STATE_DIR/good"
  docker image prune -f >/dev/null 2>&1 || true
  echo "==> live: ${target:0:7} $(git log -1 --format=%s)"
  exit 0
fi

echo "!! ${target:0:7} failed (build or health check). Going back to ${current:0:7}."
echo "$target" > "$STATE_DIR/failed"
git reset -q --hard "$current"
up && health && echo "==> back on ${current:0:7}" || echo "!! the previous version did not come back either. Check: docker compose logs core"
exit 1
