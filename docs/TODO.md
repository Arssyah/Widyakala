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

## Tahap 2: Absensi & Raport
- [x] Tahap 2A — Absensi harian (`attendance.attendance_records`, `attendance_excuse_files`), hitung batas 3 hari sekolah (Senin–Jumat inklusif hari pertama), unggah & verifikasi surat sakit/izin, dan rekap kelas (`/attendance`)
- [x] Tahap 2B — Raport (KKM per mapel/tingkat, periode tengah & akhir semester, input nilai, peringkat per kelas & per tingkat dengan pemisah alpa, finalisasi snapshot, dan cetak raport di `/report-card`)

## Tahap 3: Inventaris & Sewa Ruangan
- [x] Inventaris (`inventory.rooms`, `items`, `procurement_requests`, `room_rentals`), API `/inventory`, dan halaman `/inventory` (stok barang + indikator stok menipis, ruangan, pengajuan kebutuhan barang baru, sewa ruangan event anti-bentrok)

## Tahap 4: Perpustakaan
- [x] Perpustakaan (`library.books`, `book_loans`, `reading_logs`), API `/library`, integrasi aktivitas perpustakaan sebagai pemisah peringkat raport #2 (`totalScore` → `alpaCount` → `libraryActivityCount`), dan halaman `/library` (katalog buku lama/baru, peminjaman & pengembalian stok otomatis, catatan bacaan murid)

## Tahap 5: Persuratan & Arsip 10 Tahun
- [x] Persuratan (`correspondence.letter_templates`, `letters`, `archives`), API `/correspondence`, alur persetujuan Kepala Sekolah (`draft` → `pending_approval` → `approved`/`rejected` → `archived`), unggah arsip PDF/gambar non-publik (`data/archives/`) dengan checksum SHA-256 & retensi bawaan 10 tahun, pratinjau cetak berkop dinamis, dan halaman `/correspondence`

## Tahap 6: Profil Sekolah, PPDB & Info Lowongan Kerja
- [x] Situs Publik & Pengelolaan (`public_site.school_profile`, `ppdb_applications`, `job_vacancies`), API publik (`/api/v1/public/*` tanpa login) & pengelolaan (`/api/v1/public-site/*` ber-RBAC), halaman publik `/school` (profil/visi/misi, formulir PPDB & cek status registrasi, info lowongan guru/staff), dan dasbor pengelolaan `/public-site`

## Berikutnya
- [x] Alur persetujuan Kepala Sekolah & riwayat log data terkait untuk penghapusan akun di produksi (`D-030`, `D-036`)
- [ ] Latih deploy sekali di VPS sementara sebelum rilis sekolah pertama (`docs/DEPLOY.md`)
