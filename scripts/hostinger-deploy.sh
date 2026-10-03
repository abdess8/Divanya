#!/usr/bin/env bash
# Post-sync deploy for Hostinger (VPS / Cloud / SSH).
# Safe to re-run after every GitHub sync. Does NOT modify .env.
#
# Usage:
#   cd ~/domains/YOUR_DOMAIN/laravel
#   bash scripts/hostinger-deploy.sh
#
set -euo pipefail

APP_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_ROOT"

echo "==> App root: $APP_ROOT"

if [[ ! -f .env ]]; then
  echo "ERROR: .env missing. Copy .env.example to .env and configure it once, then re-run."
  exit 1
fi

if ! grep -qE '^APP_KEY=base64:' .env; then
  echo "WARN: APP_KEY looks empty — run: php artisan key:generate"
fi

echo "==> composer install"
composer install --no-dev --optimize-autoloader --no-interaction

echo "==> Ensure storage & cache dirs are writable"
mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache
chmod -R ug+rwx storage bootstrap/cache 2>/dev/null || true

if [[ ! -e public/storage ]]; then
  echo "==> Linking public/storage"
  php artisan storage:link || ln -sfn ../storage/app/public public/storage || true
fi

echo "==> migrate"
php artisan migrate --force

echo "==> caches"
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Drop Vite hot file if a local dev leftover was synced
rm -f public/hot

echo ""
echo "Deploy OK. .env was left untouched."
echo "If the site 404s, point document root at public/ or run: bash scripts/hostinger-link-public.sh"
