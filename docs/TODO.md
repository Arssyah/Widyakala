# TODO

## Migrasi ke Antigravity (lakukan dulu)
- [x] Salin folder `widyakala` ke laptop, jalankan `git init`, buat commit pertama
- [x] Pasang Antigravity, login, buka folder `widyakala`
- [x] Uji: minta agent meringkas aturan proyek dari `AGENTS.md` (pastikan terbaca)
- [x] Jangan aktifkan mode yang menjalankan semua perintah tanpa izin (YOLO); biarkan agent meminta izin
- [x] Kirim prompt awal (lihat percakapan migrasi), lalu mulai langkah pertama tahap 0

## Tahap 0: Fondasi (aktif)
- [x] Dokumen SPEC, ARCHITECTURE, DECISIONS, AGENTS.md
- [x] Kerangka infra dev: PostgreSQL via Docker Compose, `.env.example`, skrip backup/restore
- [x] Jalankan compose dev di laptop dan pastikan database berstatus healthy
- [x] Buat `apps/api` (NestJS) + TypeORM 1.0 + koneksi PostgreSQL
- [x] Uji kecil: tabel `users`, satu migration, satu seed admin (finalisasi pilihan ORM)
- [x] Modul `auth`: login, ganti password wajib di login pertama, refresh token, rate limiting
- [x] Modul `access`: roles, apps, role_app_access, user_app_access, guard di backend
- [x] Log audit dasar
- [x] Buat `apps/web` (Nuxt): halaman login dan portal aplikasi
- [x] Konfigurasi per sekolah di `infra/tenants/<sekolah>/`
- [x] Dockerfile api/web, `compose.prod.yml`, Caddyfile
- [x] `infra/scripts/new-tenant.sh`
- [x] Uji backup dan restore
- [x] `docs/DEPLOY.md` dan `docs/MIGRATION-TO-CLIENT.md`
- [ ] Latih deploy sekali di VPS sementara
- [x] Isi bagian "Perintah" di `AGENTS.md`

## Tahap 1: Data Induk
- [x] Tahap 1A — Struktur akademik (`academic.academic_years`, `semesters`, `subjects`, `classes`, `class_subjects`), modul API `/academic`, dan halaman `/academic` (tahun ajaran & semester aktif tunggal, mapel, kelas, wali kelas, mapel kelas)
- [x] Tahap 1B — Data murid, guru, wali (`W-XXXXXX`), relasi `student_guardians`, penempatan `class_students`, dan kartu akun wali
- [x] Tahap 1C — Impor CSV data induk (`imports` schema + endpoint template/pratinjau/simpan/riwayat + UI tab Impor CSV & unduh kredensial)

## Berikutnya
- Tahap 2: absensi harian + surat izin digital dan raport (KKM, nilai tengah/akhir semester, peringkat, cetak raport). Lihat `SPEC.md`.
