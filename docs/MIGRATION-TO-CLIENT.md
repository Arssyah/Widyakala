# Panduan Migrasi Instalasi ke Server Sekolah

Panduan untuk memindahkan instalasi satu sekolah (database PostgreSQL, folder konfigurasi tenant, dan volume arsip) dari VPS pengembang ke server milik sekolah.

## 1. Persiapan di Server Lama (VPS Pengembang)
1. Informasikan jeda pemeliharaan kepada admin sekolah agar tidak ada perubahan data saat pemindahan.
2. Hentikan sementara layanan aplikasi (`api`, `web`, `caddy`) sambil tetap menyalakan `db`:
   ```bash
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml stop caddy web api
   ```
3. Buat dump database terbaru:
   ```bash
   ./infra/scripts/backup.sh
   ```
   Catat file `.sql.gz` terbaru di `./backups/`.
4. Arsipkan data volume `archive_data` (jika sudah terisi file surat/arsip):
   ```bash
   docker run --rm -v school-app_archive_data:/source:ro -v "$PWD/backups:/backup" alpine tar czf /backup/archive_data.tar.gz -C /source .
   ```
5. Salin dengan aman (`scp`/`rsync` terenkripsi) ke server sekolah:
   - File `.sql.gz` hasil backup database.
   - File `archive_data.tar.gz`.
   - Folder `infra/tenants/<kode-sekolah>/` (bila belum ada di git).
   - Nilai `.env` produksi (buat ulang secret baru di server tujuan bila diperlukan).

## 2. Pemulihan di Server Baru (Server Sekolah)
1. Siapkan server sesuai prasyarat di [DEPLOY.md](DEPLOY.md), lalu clone repository pada **tag rilis yang sama** dengan server lama.
2. Salin `.env` dan folder `infra/tenants/<kode-sekolah>/` ke direktori repo.
3. Build image dan nyalakan hanya `db` terlebih dahulu:
   ```bash
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml build
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml up -d db
   ```
4. Tunggu `db` berstatus `healthy`, lalu pulihkan database:
   ```bash
   ./infra/scripts/restore.sh backups/<file-backup>.sql.gz
   ```
5. Pulihkan volume arsip:
   ```bash
   docker volume create school-app_archive_data
   docker run --rm -v school-app_archive_data:/target -v "$PWD/backups:/backup:ro" alpine tar xzf /backup/archive_data.tar.gz -C /target
   ```
6. Nyalakan seluruh stack produksi:
   ```bash
   docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml up -d
   ```

## 3. Cutover DNS & Verifikasi
1. Arahkan DNS domain sekolah ke IP server baru (sesuaikan `SCHOOL_DOMAIN` & `CORS_ORIGIN` di `.env` jika domain berubah).
2. Verifikasi `https://<domain-sekolah>/api/v1/health`, login pengguna, dan data yang dipulihkan.
3. Setelah stabil, hapus backup sementara yang tidak perlu dan nonaktifkan instalasi lama.
