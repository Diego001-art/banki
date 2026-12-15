#!/usr/bin/env bash
# Сборка для своего домена (без префикса /banki) и упаковка в zip: корень архива = корень сайта.
# Использование: SITE_URL=https://cashsoft.ru bash scripts/pack-hosting.sh [путь/к/архиву.zip]
set -euo pipefail
cd "$(dirname "$0")/.."
ZIP="${1:-/tmp/gen/cashsoft-hosting.zip}"
export SITE_URL="${SITE_URL:-https://cashsoft.ru}"
npm run build:hosting
mkdir -p "$(dirname "$ZIP")"
rm -f "$ZIP"
# в архив попадают и точечные файлы (.htaccess)
(cd out && zip -qr -X "$ZIP" . -x "admin/storage/auth.php" "admin/storage/attempts.php" "admin/storage/refs.php")
echo "Готово: $ZIP ($(du -h "$ZIP" | cut -f1)), SITE_URL=$SITE_URL"
