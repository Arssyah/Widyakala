# Panduan Deploy Produksi (VPS Hostinger / Server Sekolah)

Panduan ringkas untuk men-deploy satu instalasi sekolah ke VPS Ubuntu menggunakan Docker Compose dan Caddy HTTPS.

## 1. Prasyarat Server
- VPS Ubuntu 22.04/24.04 LTS dengan Docker Engine dan Docker Compose plugin terpasang.
- Firewall (UFW): hanya buka port `22` (SSH), `80` (HTTP redirect), dan `443` (HTTPS).
- SSH hanya memakai *key authentication* (nonaktifkan login password dan root login langsung).
- Record DNS `A` untuk domain sekolah sudah diarahkan ke IP publik VPS sebelum menyalakan Caddy.

## 2. Siapkan Kode dan Konfigurasi
1. Clone repository pada tag rilis yang ditentukan:
   ```bash
   git clone <url-repo> school-app
   cd school-app
   ```
2. Salin `.env.example` menjadi `.env` (jangan pernah commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Isi variabel wajib di `.env` (kutip nilai yang mengandung spasi atau tanda kurung, mis. `"SD Contoh"`):
   - `DB_NAME`, `DB_USER`, `DB_PASSWORD` (password kuat acak).
   - `SCHOOL_DOMAIN=<domain-sekolah>` dan `CORS_ORIGIN=https://<domain-sekolah>`.
   - `TENANT_CODE=<kode-sekolah>` (huruf kecil, angka, tanda hubung `-`).
   - `COOKIE_SECURE=true` (wajib `true` di produksi HTTPS).
   - `JWT_ACCESS_SECRET` (string acak minimal 32 karakter, mis. `openssl rand -hex 32`).
   - `SEED_ADMIN_LOGIN_ID`, `SEED_ADMIN_FULL_NAME`, `SEED_ADMIN_PASSWORD` (ganti setelah login pertama).
   - `NUXT_PUBLIC_SCHOOL_NAME` dan `NUXT_PUBLIC_PRIMARY_COLOR` sebagai fallback SSR.
4. Sesuaikan folder `infra/tenants/<kode-sekolah>/` (`tenant.json` dan logo sekolah).

## 3. Provisioning Awal & Menyalakan Stack
1. Build image produksi:
   ```bash
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml build
   ```
2. Jalankan skrip setup tenant baru (membuat database, menjalankan migration, dan seed admin + peran/aplikasi):
   ```bash
   ./infra/scripts/new-tenant.sh <kode-sekolah>
   ```
3. Nyalakan seluruh layanan (`db`, `api`, `web`, `caddy`):
   ```bash
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml up -d
   ```

## 4. Verifikasi Pasca-Deploy
1. Periksa status container (`db` dan `api` harus `healthy`):
   ```bash
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml ps
   ```
2. Uji endpoint kesehatan lewat domain:
   ```bash
   curl -fsS https://<domain-sekolah>/api/v1/health
   ```
   Harus mengembalikan `{"status":"ok","database":"up"}`.
3. Buka `https://<domain-sekolah>/login`, masuk dengan akun `SEED_ADMIN_*`, dan langsung selesaikan penggantian password awal di `/change-password`.

## 5. Update Rilis & Backup Rutin
- **Update rilis**:
  1. Ambil backup database terlebih dahulu (`./infra/scripts/backup.sh`).
  2. Checkout tag rilis baru, build ulang image, jalankan migration, lalu `up -d`:
     ```bash
     docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml build
     docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml run --rm --no-deps api node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
     docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml up -d
     ```
- **Backup harian**:
  - Jalankan `./infra/scripts/backup.sh` via cron harian dan salin hasil `.sql.gz` serta volume `archive_data` ke lokasi **di luar server** (terenkripsi).
  - Uji `./infra/scripts/restore.sh` secara berkala di database kosong.
