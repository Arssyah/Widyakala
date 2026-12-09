#!/usr/bin/env bash
# Pulihkan database dari file backup. Jalankan dari root repo:
#   ./infra/scripts/restore.sh backups/school_app_YYYYMMDD_HHMMSS.sql.gz
# Gunakan pada database KOSONG (atau yang boleh ditimpa).
set -euo pipefail

FILE="${1:?Pemakaian: restore.sh <file.sql.gz>}"
COMPOSE=(docker compose --env-file .env -f infra/docker/compose.yml)

set -a
# shellcheck disable=SC1091
source .env
set +a

read -r -p "Ini akan menulis ke database '$DB_NAME'. Lanjut? (ketik ya) " ANSWER
[ "$ANSWER" = "ya" ] || { echo "Dibatalkan."; exit 1; }

gunzip -c "$FILE" | "${COMPOSE[@]}" exec -T db psql -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1
echo "Restore selesai."
