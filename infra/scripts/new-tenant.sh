#!/usr/bin/env bash
# Menyiapkan instalasi tenant/sekolah baru: folder konfigurasi, database, migration, dan seed admin.
# Jalankan dari root repo:
#   ./infra/scripts/new-tenant.sh <kode-sekolah>
set -euo pipefail

TENANT_ARG="${1:-}"
if [ -z "$TENANT_ARG" ]; then
  echo "Pemakaian: ./infra/scripts/new-tenant.sh <kode-sekolah>" >&2
  exit 1
fi

if ! [[ "$TENANT_ARG" =~ ^[a-z0-9-]+$ ]]; then
  echo "Kode sekolah hanya boleh huruf kecil, angka, dan tanda hubung (-)." >&2
  exit 1
fi

if [ ! -f ".env" ]; then
  echo "File .env tidak ditemukan. Salin .env.example ke .env lalu isi nilainya terlebih dahulu." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

TENANT_DIR_HOST="infra/tenants/$TENANT_ARG"
if [ ! -d "$TENANT_DIR_HOST" ]; then
  if [ ! -d "infra/tenants/example-sd" ]; then
    echo "Template infra/tenants/example-sd tidak ditemukan." >&2
    exit 1
  fi
  cp -r "infra/tenants/example-sd" "$TENANT_DIR_HOST"
  echo "Folder konfigurasi dibuat: $TENANT_DIR_HOST (sesuaikan tenant.json dan logo sebelum rilis)."
fi

if [ "${TENANT_CODE:-}" != "$TENANT_ARG" ]; then
  echo "PERHATIAN: TENANT_CODE di .env ('${TENANT_CODE:-}') berbeda dari argumen '$TENANT_ARG'." >&2
  echo "Pastikan TENANT_CODE=$TENANT_ARG di .env sebelum menyalakan layanan." >&2
fi

COMPOSE=(docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml)

echo "1/4 Menyalakan database PostgreSQL..."
"${COMPOSE[@]}" up -d db

echo "2/4 Menunggu database berstatus healthy..."
for i in $(seq 1 30); do
  STATUS="$(docker inspect -f '{{.State.Health.Status}}' "$("${COMPOSE[@]}" ps -q db)" 2>/dev/null || true)"
  if [ "$STATUS" = "healthy" ]; then
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "Database tidak mencapai status healthy." >&2
    exit 1
  fi
  sleep 2
done

echo "3/4 Memastikan database '$DB_NAME' tersedia..."
DB_EXISTS="$("${COMPOSE[@]}" exec -T db psql -U "$DB_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}';" || true)"
if [ "$DB_EXISTS" != "1" ]; then
  "${COMPOSE[@]}" exec -T db psql -U "$DB_USER" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$DB_NAME\" OWNER \"$DB_USER\";"
fi

echo "4/4 Menjalankan migration dan seed awal..."
"${COMPOSE[@]}" run --rm --no-deps -e TENANT_CODE="$TENANT_ARG" -e TENANT_DIR="/app/infra/tenants/$TENANT_ARG" api \
  node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js

"${COMPOSE[@]}" run --rm --no-deps -e TENANT_CODE="$TENANT_ARG" -e TENANT_DIR="/app/infra/tenants/$TENANT_ARG" api \
  node dist/database/seeds/seed-admin.js

echo "Setup tenant '$TENANT_ARG' selesai."
echo "Langkah berikut: jalankan '${COMPOSE[*]} up -d' dan pastikan admin segera mengganti password awal."
