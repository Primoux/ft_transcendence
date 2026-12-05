#!/bin/sh
# First install on the server: run once as the user owning the clone (not root), from an up-to-date dev.
# Safe to run again: it keeps an existing .env and only reinstalls the timer.
set -eu

cd "$(dirname "$0")/.."
dir=$(pwd)
user=$(id -un)
units=/etc/systemd/system

if [ "$(id -u)" -eq 0 ]; then
    echo "Run this as the user owning $dir, not root: it asks for sudo when needed." >&2
    exit 1
fi
if ! docker info >/dev/null 2>&1; then
    echo "$user can't use Docker: sudo usermod -aG docker $user, then log out and back in." >&2
    exit 1
fi

if ! command -v jq >/dev/null; then
    sudo apt-get install -y jq
fi

# 1. .env: generated once, then the values only a human has must be filled in.
if [ ! -f .env ]; then
    ./make_env.sh
fi
value() { grep -m1 "^$1=" .env | cut -d= -f2- || true; }
missing=""
for key in FRONTEND_URL SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS \
           DISCORD_CLIENT_ID DISCORD_CLIENT_SECRET DISCORD_REDIRECT_URI; do
    case "$(value "$key")" in
        "" | CHANGEME) missing="$missing $key" ;;
    esac
done
if [ -n "$missing" ]; then
    echo "Fill in these values in $dir/.env, then run this script again:" >&2
    for key in $missing; do echo "  $key" >&2; done
    exit 1
fi

# 2. First start: the timer only deploys newer commits, it never starts the stack itself.
make prod
echo "Waiting for the site to answer..."
healthy=""
for _ in $(seq 1 60); do
    if curl -fsS --cacert certs/cert.pem https://localhost:8443/api/health >/dev/null 2>&1; then
        healthy=yes
        break
    fi
    sleep 5
done
if [ -z "$healthy" ]; then
    echo "The site didn't become healthy, see: docker compose logs" >&2
    exit 1
fi

# 3. Timer: copies are edited in place, the repo's files stay clean (poll.sh refuses a dirty clone).
sed -e "s|@USER@|$user|" -e "s|@DIR@|$dir|" deploy/transcendence-deploy.service \
    | sudo tee "$units/transcendence-deploy.service" >/dev/null
sudo cp deploy/transcendence-deploy.timer "$units/"
sudo systemctl daemon-reload
sudo systemctl enable --now transcendence-deploy.timer

echo
echo "Installed. Deployed commit: $(git rev-parse --short HEAD)"
systemctl list-timers transcendence-deploy.timer --no-pager
echo
echo "The Owner account's password is in the backend logs: docker compose logs backend | grep -i password"
echo "Deploy logs: journalctl -u transcendence-deploy -f"
