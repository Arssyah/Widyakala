# Aplikasi Sekolah Terpadu

Aplikasi sekolah dengan satu login dan banyak modul. Baca `docs/SPEC.md` dan `docs/ARCHITECTURE.md`.

## Menjalankan untuk development

Prasyarat: Docker dan Docker Compose, serta Node.js 20 atau lebih baru (`pnpm` dijalankan via `corepack pnpm`).

```bash
cp .env.example .env          # lalu isi DB_PASSWORD, JWT_ACCESS_SECRET, dan SEED_ADMIN_PASSWORD
docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.dev.yml up -d
docker compose --env-file .env -f infra/docker/compose.yml ps    # tunggu status healthy

corepack pnpm install
corepack pnpm api:migration:run
corepack pnpm api:seed:admin
corepack pnpm api:dev         # terminal 1 (API)
corepack pnpm web:dev         # terminal 2 (Web Nuxt)
```

Backup dan restore: `./infra/scripts/backup.sh` dan `./infra/scripts/restore.sh <file>`.
Deploy produksi dan migrasi server: baca `docs/DEPLOY.md` dan `docs/MIGRATION-TO-CLIENT.md`.

Status: Tahap 0 (fondasi) selesai di lokal (DB dev, `apps/api` auth/access/users/audit/tenant, `apps/web` login/portal/admin, konfigurasi tenant, Dockerfile, `compose.prod.yml`, Caddyfile, `new-tenant.sh`, uji backup/restore). Tinggal uji deploy di VPS sementara sebelum Tahap 1 (data induk).
