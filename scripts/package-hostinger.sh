#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
output="$(realpath -m "${1:-/tmp/sbba-hostinger-release.zip}")"
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

cd "$repo_root"
npm run lint
node scripts/export-catalog.mjs
npx vite build --base=/

mkdir -p "$workdir/public_html/api" "$workdir/sbba-private"
cp -a dist/. "$workdir/public_html/"
rm -rf "$workdir/public_html/review"
cp backend/api/index.php "$workdir/public_html/api/index.php"
cp backend/api/setup-admin.php "$workdir/public_html/api/setup-admin.php"
cp backend/catalog.json "$workdir/sbba-private/catalog.json"
cp backend/config.example.php "$workdir/sbba-private/config.example.php"
cp backend/private.htaccess "$workdir/sbba-private/.htaccess"
cp backend/schema.sql "$workdir/schema.sql"
cp backend/bin/create-admin.php "$workdir/create-admin.php"
cp backend/README.md "$workdir/README.md"

mkdir -p "$(dirname "$output")"
(cd "$workdir" && zip -qr "$output" .)
printf 'Paket Hostinger siap: %s\n' "$output"
printf 'Isi: public_html/, sbba-private/ (template saja), schema.sql, create-admin.php, README.md\n'
