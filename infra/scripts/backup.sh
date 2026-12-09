#!/usr/bin/env bash
# Backup database ke file .sql.gz. Jalankan dari root repo: ./infra/scripts/backup.sh
# PENTING: salin hasilnya juga ke lokasi DI LUAR server; backup di server yang sama belum aman.
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
COMPOSE=(docker compose --env-file .env -f infra/docker/compose.yml)

set -a
# shellcheck disable=SC1091
source .env
set +a

mkdir -p "$BACKUP_DIR"
FILE="$BACKUP_DIR/${DB_NAME}_$(date +%Y%m%d_%H%M%S).sql.gz"

"${COMPOSE[@]}" exec -T db pg_dump -U "$DB_USER" -d "$DB_NAME" --no-owner | gzip > "$FILE"
echo "Backup selesai: $FILE"
echo "Ingat: salin ke lokasi di luar server."
