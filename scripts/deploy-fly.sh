#!/usr/bin/env bash
# First deploy of the website (Open SaaS / Wasp) to Fly.io with an external Postgres such as Supabase.
# Run it yourself in WSL or Linux: bash scripts/deploy-fly.sh
# Secrets are typed by you (hidden input) and passed straight to Fly. Nothing is written to the repo.
# Later deploys: cd apps/saas && EMAIL_FROM=... REACT_APP_PADDLE_CLIENT_TOKEN=... REACT_APP_PADDLE_SANDBOX_MODE=true wasp deploy fly deploy
set -euo pipefail

APP="${APP:-globalnamesearch}"
REGION="${REGION:-fra}"
SERVER="$APP-server"
cd "$(dirname "$0")/../apps/saas"
# shellcheck disable=SC1090
[ -f "$HOME/gns-env.sh" ] && source "$HOME/gns-env.sh"

ask() { # ask VAR "prompt" [secret]
  local val
  if [ "${3:-}" = secret ]; then read -rsp "$2: " val; echo; else read -rp "$2: " val; fi
  printf -v "$1" '%s' "$val"
}

flyctl auth whoami >/dev/null || { echo "Run 'flyctl auth login' first."; exit 1; }

if [ ! -f fly-server.toml ]; then
  echo "Creating Fly apps $APP-server and $APP-client in $REGION ..."
  wasp deploy fly setup "$APP" "$REGION"
fi

echo "Enter the values. Hidden fields do not show what you type."
ask DATABASE_URL "Supabase session pooler URL (postgresql://postgres.<ref>:<password>@...:5432/postgres)" secret
ask SMTP_USERNAME "Brevo SMTP login"
ask SMTP_PASSWORD "Brevo SMTP key" secret
ask EMAIL_FROM "Verified sender address in Brevo"
ask ADMIN_EMAILS "Admin email (the email you will sign up with on the website)"
ask PADDLE_API_KEY "Paddle API key" secret
ask PADDLE_WEBHOOK_SECRET "Paddle notification secret key" secret
ask PLAN_MONTHLY "Paddle price ID monthly (pri_...)"
ask PLAN_YEARLY "Paddle price ID yearly (pri_...)"
ask PADDLE_CLIENT_TOKEN "Paddle client-side token" secret
ask SANDBOX "Paddle sandbox? (true/false)"

# Shared secret for the RevenueCat webhook. Stored as Fly secret and in a private file for you.
RC_FILE="$HOME/.gns-revenuecat-webhook-auth"
if [ ! -f "$RC_FILE" ]; then (umask 077 && openssl rand -hex 24 > "$RC_FILE"); fi
RC_AUTH="$(cat "$RC_FILE")"

flyctl secrets set --stage -a "$SERVER" \
  DATABASE_URL="$DATABASE_URL" \
  SMTP_HOST=smtp-relay.brevo.com SMTP_PORT=587 \
  SMTP_USERNAME="$SMTP_USERNAME" SMTP_PASSWORD="$SMTP_PASSWORD" \
  ADMIN_EMAILS="$ADMIN_EMAILS" \
  PADDLE_API_KEY="$PADDLE_API_KEY" PADDLE_WEBHOOK_SECRET="$PADDLE_WEBHOOK_SECRET" \
  PADDLE_SANDBOX_MODE="$SANDBOX" \
  PAYMENTS_PRO_MONTHLY_PLAN_ID="$PLAN_MONTHLY" PAYMENTS_PRO_YEARLY_PLAN_ID="$PLAN_YEARLY" \
  REVENUECAT_WEBHOOK_AUTH="$RC_AUTH" \
  NAMECHECK_FREE_FULL_SCANS_PER_DAY=3 >/dev/null
echo "Secrets staged on $SERVER."

EMAIL_FROM="$EMAIL_FROM" \
REACT_APP_PADDLE_CLIENT_TOKEN="$PADDLE_CLIENT_TOKEN" \
REACT_APP_PADDLE_SANDBOX_MODE="$SANDBOX" \
  wasp deploy fly deploy

echo
echo "Website: https://$APP-client.fly.dev"
echo "Server:  https://$SERVER.fly.dev"
echo "Paddle webhook URL:     https://$SERVER.fly.dev/payments-webhook"
echo "RevenueCat webhook URL: https://$SERVER.fly.dev/api/revenuecat-webhook"
echo "RevenueCat Authorization value is in $RC_FILE"
