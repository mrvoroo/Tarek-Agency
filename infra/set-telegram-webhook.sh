#!/usr/bin/env bash
# Points the Telegram bot at the server (production). Run on the server from /opt/agency.
set -euo pipefail
set -a; . ./.env; set +a
: "${TELEGRAM_BOT_TOKEN:?missing in .env}" "${TELEGRAM_WEBHOOK_SECRET:?missing in .env}" "${PUBLIC_BASE_URL:?missing in .env}"
curl -fsS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=${PUBLIC_BASE_URL}/telegram/webhook" \
  --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
  --data-urlencode 'allowed_updates=["message","callback_query"]'
echo
