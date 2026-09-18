#!/usr/bin/env bash
# Hostinger VPS / Cloud — prepare Node + Puppeteer Chromium for Spatie Browsershot
# Does NOT change Laravel PDF design. Run from the Laravel app root (backend/).
#
# Usage:
#   cd ~/domains/YOUR_DOMAIN/public_html   # or your Laravel root
#   bash scripts/hostinger-browsershot-setup.sh
#
set -euo pipefail

APP_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_ROOT"

echo "==> App root: $APP_ROOT"

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node is not installed or not on PATH."
  echo "On Hostinger VPS: install Node 20+ (nvm or apt), then re-run."
  exit 1
fi

echo "==> node: $(command -v node) ($(node -v))"
echo "==> npm:  $(command -v npm) ($(npm -v))"

echo "==> Installing npm dependencies (including puppeteer)..."
npm install --no-fund --no-audit

export PUPPETEER_CACHE_DIR="${PUPPETEER_CACHE_DIR:-$APP_ROOT/.cache/puppeteer}"
mkdir -p "$PUPPETEER_CACHE_DIR"

echo "==> Installing Chromium for Puppeteer into $PUPPETEER_CACHE_DIR ..."
npx puppeteer browsers install chrome

CHROME_BIN="$(find "$PUPPETEER_CACHE_DIR" -type f -path '*/chrome-linux64/chrome' 2>/dev/null | head -n 1 || true)"
if [[ -z "$CHROME_BIN" ]]; then
  CHROME_BIN="$(find "$PUPPETEER_CACHE_DIR" -type f -path '*/chrome-linux/chrome' 2>/dev/null | head -n 1 || true)"
fi
if [[ -z "$CHROME_BIN" ]]; then
  CHROME_BIN="$(find "$HOME/.cache/puppeteer" -type f \( -path '*/chrome-linux64/chrome' -o -path '*/chrome-linux/chrome' \) 2>/dev/null | head -n 1 || true)"
fi

if [[ -z "$CHROME_BIN" ]]; then
  echo "ERROR: Chrome binary not found after install."
  exit 1
fi

chmod +x "$CHROME_BIN" || true
echo "==> Chrome: $CHROME_BIN"

# PHP often runs with cwd=public — help Browsershot find node_modules without code changes
if [[ -d "$APP_ROOT/public" && ! -e "$APP_ROOT/public/node_modules" ]]; then
  echo "==> Symlinking public/node_modules -> ../node_modules"
  ln -sfn ../node_modules "$APP_ROOT/public/node_modules"
fi

NODE_BIN="$(command -v node)"
NPM_BIN="$(command -v npm)"

ENV_FILE="$APP_ROOT/.env"
upsert_env() {
  local key="$1" value="$2"
  if [[ ! -f "$ENV_FILE" ]]; then
    echo "WARN: $ENV_FILE missing — print values only"
    echo "$key=$value"
    return
  fi
  if grep -qE "^${key}=" "$ENV_FILE"; then
    # portable in-place replace
    awk -v k="$key" -v v="$value" 'BEGIN{FS=OFS="="} $1==k{$0=k"="v} {print}' "$ENV_FILE" > "$ENV_FILE.tmp"
    mv "$ENV_FILE.tmp" "$ENV_FILE"
  else
    printf '\n%s=%s\n' "$key" "$value" >> "$ENV_FILE"
  fi
  echo "  set $key=$value"
}

echo "==> Writing .env paths"
upsert_env "NODE_BINARY" "$NODE_BIN"
upsert_env "NPM_BINARY" "$NPM_BIN"
upsert_env "CHROME_PATH" "$CHROME_BIN"
upsert_env "PUPPETEER_CACHE_DIR" "$PUPPETEER_CACHE_DIR"
upsert_env "PUPPETEER_EXECUTABLE_PATH" "$CHROME_BIN"

if command -v php >/dev/null 2>&1; then
  echo "==> Clearing Laravel config cache"
  php artisan config:clear || true
  echo "==> Running pdf:diagnose --try"
  php artisan pdf:diagnose --try --write-env || true
fi

echo ""
echo "Done. Ensure PHP allows proc_open/exec (php.ini / hPanel)."
echo "Browsershot already uses --no-sandbox --disable-setuid-sandbox --disable-dev-shm-usage."
echo "Test preview: /devis/{number}/preview"
