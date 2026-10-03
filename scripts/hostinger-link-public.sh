#!/usr/bin/env bash
# Point Hostinger public_html at Laravel public/ via symlink.
#
# Usage (from Laravel root, e.g. ~/domains/YOUR_DOMAIN/laravel):
#   bash scripts/hostinger-link-public.sh
#   bash scripts/hostinger-link-public.sh /home/USER/domains/YOUR_DOMAIN/public_html
#
set -euo pipefail

APP_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUBLIC_DIR="$APP_ROOT/public"

if [[ ! -f "$PUBLIC_DIR/index.php" ]]; then
  echo "ERROR: $PUBLIC_DIR/index.php not found"
  exit 1
fi

TARGET="${1:-}"
if [[ -z "$TARGET" ]]; then
  # Default: sibling public_html next to laravel/ under the domain folder
  DOMAIN_DIR="$(dirname "$APP_ROOT")"
  TARGET="$DOMAIN_DIR/public_html"
fi

echo "==> Laravel public: $PUBLIC_DIR"
echo "==> Web root target: $TARGET"

if [[ -L "$TARGET" ]]; then
  echo "==> Replacing existing symlink"
  rm -f "$TARGET"
elif [[ -d "$TARGET" ]]; then
  # Keep .well-known (SSL) if present, then replace folder with symlink
  if [[ -d "$TARGET/.well-known" ]]; then
    echo "==> Preserving .well-known into public/"
    mkdir -p "$PUBLIC_DIR/.well-known"
    cp -a "$TARGET/.well-known/." "$PUBLIC_DIR/.well-known/" || true
  fi
  BACKUP="${TARGET}.bak.$(date +%Y%m%d%H%M%S)"
  echo "==> Renaming existing public_html -> $BACKUP"
  mv "$TARGET" "$BACKUP"
elif [[ -e "$TARGET" ]]; then
  echo "ERROR: $TARGET exists and is not a directory/symlink"
  exit 1
fi

ln -sfn "$PUBLIC_DIR" "$TARGET"
echo "==> Linked: $TARGET -> $PUBLIC_DIR"
ls -la "$TARGET" | head -n 5
echo "Done."
