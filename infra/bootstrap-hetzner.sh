#!/usr/bin/env bash
# One-command setup for a fresh Hetzner Cloud server (Ubuntu 24.04, location Nuremberg or Falkenstein).
#
# From the laptop, after creating the server with your SSH key:
#   scp infra/bootstrap-hetzner.sh root@SERVER_IP:/root/
#   ssh root@SERVER_IP "DOMAIN=example.de OWNER_EMAIL=you@example.de bash /root/bootstrap-hetzner.sh"
#
# Or straight from GitHub on the server (the repo is public):
#   curl -fsSL https://raw.githubusercontent.com/mrvoroo/tarek-agency/main/infra/bootstrap-hetzner.sh | DOMAIN=example.de OWNER_EMAIL=you@example.de bash
#
# After this the server deploys itself: every 2 minutes it pulls main and, if there is a new commit,
# rebuilds and restarts (infra/deploy.sh, with health check + automatic rollback).
# Private repo: create a GitHub deploy key or a fine-grained read-only token and use
#   REPO_URL=https://<token>@github.com/mrvoroo/tarek-agency.git
# Safe to run again: every step checks whether it is already done.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/mrvoroo/tarek-agency.git}"
DOMAIN="${DOMAIN:-}"
OWNER_EMAIL="${OWNER_EMAIL:-}"   # console login for Tarek + Let's Encrypt contact
APP_DIR=/opt/agency
APP_USER=agency

echo "==> system updates + basics"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl git ufw fail2ban unattended-upgrades docker.io docker-compose-v2 openssl
systemctl enable --now docker
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> firewall: SSH, HTTP, HTTPS only"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> SSH: keys only"
sed -i 's/^#\?PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^#\?PermitRootLogin .*/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
systemctl reload ssh || systemctl reload sshd || true

echo "==> app user"
id -u "$APP_USER" >/dev/null 2>&1 || useradd -m -s /bin/bash "$APP_USER"
usermod -aG docker "$APP_USER"
if [ -f /root/.ssh/authorized_keys ] && [ ! -f "/home/$APP_USER/.ssh/authorized_keys" ]; then
  install -d -m 700 -o "$APP_USER" -g "$APP_USER" "/home/$APP_USER/.ssh"
  install -m 600 -o "$APP_USER" -g "$APP_USER" /root/.ssh/authorized_keys "/home/$APP_USER/.ssh/authorized_keys"
fi

echo "==> code"
if [ ! -d "$APP_DIR/.git" ]; then git clone "$REPO_URL" "$APP_DIR"; else git -C "$APP_DIR" pull --ff-only; fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

echo "==> .env (secrets generated once, keys left empty = mock mode)"
cd "$APP_DIR"
if [ ! -f .env ]; then
  cp .env.example .env
  rnd() { openssl rand -hex 24; }
  sed -i "s|^NODE_ENV=.*|NODE_ENV=production|" .env
  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rnd)|" .env
  sed -i "s|^JARVIS_TOOL_SECRET=.*|JARVIS_TOOL_SECRET=$(rnd)|" .env
  sed -i "s|^FORMS_WEBHOOK_SECRET=.*|FORMS_WEBHOOK_SECRET=$(rnd)|" .env
  sed -i "s|^TELEGRAM_WEBHOOK_SECRET=.*|TELEGRAM_WEBHOOK_SECRET=$(rnd)|" .env
  sed -i "s|^BROWSER_EXECUTABLE=.*|BROWSER_EXECUTABLE=/usr/bin/chromium|" .env
  sed -i "s|^CONSOLE_SECRET=.*|CONSOLE_SECRET=$(rnd)|" .env
  if [ -n "$OWNER_EMAIL" ]; then
    OWNER_PASSWORD="$(openssl rand -base64 18 | tr -d '/+=')"
    sed -i "s|^ACME_EMAIL=.*|ACME_EMAIL=$OWNER_EMAIL|" .env
    sed -i "s|^CONSOLE_OWNER_EMAIL=.*|CONSOLE_OWNER_EMAIL=$OWNER_EMAIL|" .env
    sed -i "s|^CONSOLE_OWNER_PASSWORD=.*|CONSOLE_OWNER_PASSWORD=$OWNER_PASSWORD|" .env
  fi
  if [ -n "$DOMAIN" ]; then
    sed -i "s|^DOMAIN=.*|DOMAIN=$DOMAIN|" .env
    sed -i "s|^PUBLIC_BASE_URL=.*|PUBLIC_BASE_URL=https://api.$DOMAIN|" .env
    sed -i "s|^PREVIEW_BASE_URL=.*|PREVIEW_BASE_URL=https://preview.$DOMAIN|" .env
  fi
  chmod 600 .env
  chown "$APP_USER:$APP_USER" .env
fi

echo "==> daily database backup (03:30, keeps 14 days)"
install -d -m 700 /var/backups/agency
cat > /etc/cron.d/agency-backup <<CRON
30 3 * * * root cd $APP_DIR && docker compose exec -T db pg_dump -U agency agency | gzip > /var/backups/agency/brain-\$(date +\%F).sql.gz && find /var/backups/agency -name '*.sql.gz' -mtime +14 -delete
CRON

echo "==> auto-deploy from GitHub main (every 2 minutes)"
cat > /etc/systemd/system/agency-deploy.service <<UNIT
[Unit]
Description=Deploy agency from GitHub main
After=docker.service network-online.target
[Service]
Type=oneshot
Environment=APP_DIR=$APP_DIR
ExecStart=/bin/bash $APP_DIR/infra/deploy.sh
UNIT
cat > /etc/systemd/system/agency-deploy.timer <<UNIT
[Unit]
Description=Check GitHub main for a new commit every 2 minutes
[Timer]
OnBootSec=3min
OnUnitActiveSec=2min
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now agency-deploy.timer

if grep -q '^DOMAIN=$' .env; then
  echo
  echo "!! DOMAIN is empty. Set DOMAIN in $APP_DIR/.env, point api.<domain>, app.<domain> and preview.<domain> (A records) at this server,"
  echo "   then run: cd $APP_DIR && docker compose up -d --build"
  exit 0
fi

echo "==> start"
sudo -u "$APP_USER" docker compose up -d --build
sleep 5
docker compose ps
echo
echo "Done. The console: https://app.$DOMAIN"
if [ -n "${OWNER_PASSWORD:-}" ]; then
  echo "   login: $OWNER_EMAIL / $OWNER_PASSWORD"
  echo "   (shown once. Save it in your password manager. It is also in $APP_DIR/.env as CONSOLE_OWNER_PASSWORD.)"
fi
echo "Next:"
echo "  1. Put the API keys into $APP_DIR/.env (ANTHROPIC_API_KEY, TELEGRAM_BOT_TOKEN, ...), then: docker compose up -d"
echo "  2. Telegram webhook: bash infra/set-telegram-webhook.sh"
echo "  3. Health check: curl https://api.$DOMAIN/health"
echo "  4. From now on every merge to main goes live by itself in about 2-5 minutes (journalctl -u agency-deploy)."
