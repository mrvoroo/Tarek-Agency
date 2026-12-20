#!/usr/bin/env bash
# Points the Telegram bot at the server (production). Run on the server from /opt/agency.
set -euo pipefail
# Read only the three values (sourcing the whole .env breaks on values with spaces, e.g. BRIEFING_CRON).
envget() { grep -E "^$1=" .env | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'; }
TELEGRAM_BOT_TOKEN="$(envget TELEGRAM_BOT_TOKEN)"
TELEGRAM_WEBHOOK_SECRET="$(envget TELEGRAM_WEBHOOK_SECRET)"
PUBLIC_BASE_URL="$(envget PUBLIC_BASE_URL)"
: "${TELEGRAM_BOT_TOKEN:?missing in .env}" "${TELEGRAM_WEBHOOK_SECRET:?missing in .env}" "${PUBLIC_BASE_URL:?missing in .env}"
curl -fsS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=${PUBLIC_BASE_URL}/telegram/webhook" \
  --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
  --data-urlencode 'allowed_updates=["message","callback_query"]'
echo
