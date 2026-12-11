# Aplikasi Sekolah Terpadu

Aplikasi sekolah dengan satu login dan banyak modul (raport, absensi, inventaris, perpustakaan,
persuratan, profil sekolah/PPDB). Dijual per sekolah (langganan). Sekolah pertama: SD.
Satu sekolah = satu instalasi = satu database PostgreSQL.

## Stack
Backend: NestJS + TypeORM 1.0 (`@nestjs/typeorm`, Node.js 20+) | Frontend: Nuxt.js | DB: PostgreSQL | Auth: buatan sendiri (tanpa Keycloak)
Container: Docker Compose. **Jangan gunakan PHP.**

## Baca dulu sebelum mengerjakan fitur
- `docs/SPEC.md` (konsep dan lingkup terkini)
- `docs/ARCHITECTURE.md` (struktur, skema, deployment)
- `docs/DECISIONS.md` (keputusan dan alasan; jangan mengusulkan ulang yang sudah ditolak)

## Cara membaca dokumen
- **[FAKTA]**: keputusan atau pernyataan pemilik proyek; boleh dijadikan dasar.
- **[ASUMSI]**: usulan yang belum dikonfirmasi; jangan diperlakukan sebagai final, tanyakan sebelum
  bergantung padanya.
- **[TERBUKA]**: belum diputuskan; jangan memutuskan sendiri, tanyakan dulu.
- Jika dokumen saling bertentangan, tanyakan. `docs/DECISIONS.md` berisi alasan tiap keputusan.

## Perintah
Semua perintah dijalankan dari root repo (setelah menyalin `.env.example` ke `.env`; kutip nilai ber-spasi di `.env` agar `source .env` di Bash aman):
- Database dev:
  ```
  docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.dev.yml up -d
  docker compose --env-file .env -f infra/docker/compose.yml ps
  ```
- Instalasi dependensi (`pnpm` via `corepack`):
  ```
  corepack pnpm install
  ```
- API (`apps/api`, NestJS + TypeORM 1.x):
  ```
  corepack pnpm api:dev
  corepack pnpm api:build
  ```
- Migration & Seed:
  ```
  corepack pnpm api:migration:show
  corepack pnpm api:migration:run
  corepack pnpm api:migration:revert
  corepack pnpm api:seed:access
  corepack pnpm api:seed:admin
  ```
- Web (`apps/web`, Nuxt 4):
  ```
  corepack pnpm web:dev
  corepack pnpm web:typecheck
  corepack pnpm web:build
  corepack pnpm web:preview
  ```
- Produksi, tenant baru, backup & restore (Bash / Git Bash di Windows):
  ```
  ./infra/scripts/new-tenant.sh <kode-sekolah>
  ./infra/scripts/backup.sh
  ./infra/scripts/restore.sh <file.sql.gz>
  docker compose --env-file .env -f infra/docker/compose.yml -f infra/docker/compose.prod.yml up -d --build
  ```

## Aturan kode
- Modular, file kecil (sekitar maksimal 300 baris), satu file satu tanggung jawab, nama jelas.
- Komentar menjelaskan "kenapa", bukan "apa".
- Pilih kode eksplisit dan membosankan daripada trik singkat.
- Struktur per modul/fitur, bukan per jenis file di satu folder besar.

## Aturan khusus proyek
- **Tidak ada hardcode nama atau aturan khusus satu sekolah di kode.** Semua lewat konfigurasi
  tenant di `infra/tenants/<sekolah>/`.
- Semua konfigurasi lewat environment variable. Tidak ada secret di repo.
- ORM adalah **TypeORM 1.0**. Banyak contoh/tutorial berasal dari era 0.3: jangan memakai API 0.3 yang
  sudah dihapus; periksa dokumentasi dan upgrade guide 1.0 sebelum menulis kode ORM. Versi dependensi
  di-pin persis (lockfile dikomit).
- Skema DB hanya berubah lewat migration yang bisa dijalankan ulang di database kosong, dan
  dicatat di `docs/DECISIONS.md`.
- Pengecekan hak akses selalu di backend, bukan hanya di tampilan.
- Data murid adalah data pribadi anak: kumpulkan hanya data yang diperlukan, jangan mencatat
  password/token di log.
- Fitur baru tidak boleh merusak `infra/scripts/new-tenant.sh`.
- **Konsistensi desain UI:** selalu gunakan komponen dan kelas desain yang sudah ditetapkan di `apps/web/app/assets/css/main.css` dan `apps/web/app/components/` — khususnya `<UiDatePicker>` untuk semua input tanggal (jangan pakai `<input type="date">` bawaan browser), serta `.ui-input`, `.ui-select`, `.ui-btn`, `.ui-modal`, dan `.ui-tabs`.
- Jangan menghapus atau mengubah hal di luar permintaan.
- Jangan menjalankan perintah destruktif (hapus data, drop database, force push) tanpa konfirmasi
  eksplisit dari pemilik proyek.

## Aturan anti-asumsi
- Jika ada yang kurang jelas, tanyakan dulu (maksimal 5 pertanyaan) sebelum mulai.
- Tandai fakta vs asumsi. Jangan mengarang nama library, fungsi, atau opsi konfigurasi; jika ragu,
  katakan dan arahkan ke dokumentasi resmi.
- Untuk perubahan besar: jelaskan rencana (file yang disentuh dan alasannya) sebelum menulis kode.
- Rujukan teknis adalah dokumentasi resmi (NestJS, TypeORM 1.0, Nuxt), bukan ingatan model.

## Awal sesi kerja
Agent tidak mengingat sesi sebelumnya; dokumen di repo adalah satu-satunya memori. Di awal sesi: baca
file di atas dan `docs/TODO.md`, ringkas pemahamanmu dalam beberapa kalimat, lalu kerjakan satu
langkah kecil saja.

## Akhir sesi kerja
1. Perbarui `SPEC.md`/`ARCHITECTURE.md` jika konsep atau struktur berubah (tulis ulang, jangan menumpuk).
2. Tambahkan keputusan penting ke `DECISIONS.md`.
3. Tambahkan entri `CHANGELOG.md` (tandai "Revisi garansi #n" bila relevan).
4. Buat pesan commit yang bermakna.

## Mode Agent (Always-On)
- **Caveman aktif default:** jawab langsung ke inti, tanpa basa-basi/pengantar panjang, pertahankan seluruh fakta & istilah teknis secara akurat, kode tetap rapi apa adanya. Pengguna dapat mematikan sementara di sesi aktif dengan `/caveman off`.
- **Superpowers aktif default:** ikuti alur skill `superpowers` yang relevan (brainstorming sebelum fitur baru, systematic-debugging untuk bug, verification-before-completion sebelum klaim selesai).
