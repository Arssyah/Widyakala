# DECISIONS

Log keputusan. **Ditambah di bawah, tidak ditimpa.** Tiap entri: tanggal, keputusan, alasan,
alternatif yang ditolak. Jika sebuah keputusan dibatalkan, tambahkan entri baru yang menggantikannya
dan tandai entri lama sebagai "digantikan oleh D-xxx".

---

## D-001 (2026-11-10): Auth dibuat sendiri, tanpa Keycloak
- **Keputusan**: Login, peran, dan hak akses per aplikasi dibuat sendiri di modul `auth`/`access`.
- **Alasan**: Semua modul berada dalam satu aplikasi, jadi SSO antar aplikasi terpisah tidak
  dibutuhkan. Dengan pola satu instalasi per sekolah, Keycloak berarti satu layanan Java per sekolah
  (beban memori, update, dan migrasi ke server sekolah). Kebutuhan hanya pengguna, peran, dan akses
  per aplikasi.
- **Ditolak**: Keycloak. Bisa dipertimbangkan lagi jika ada pelanggan yang butuh SSO ke sistem lain.
- **Mitigasi risiko**: library teruji, rate limiting, log audit, auth terisolasi di satu modul.

## D-002 (2026-11-10): Satu sekolah = satu instalasi = satu database
- **Keputusan**: Tiap sekolah punya stack sendiri (API, web, PostgreSQL). Perbedaan antar sekolah
  lewat konfigurasi di `infra/tenants/<sekolah>/`.
- **Alasan**: Isolasi data terkuat, kode paling sederhana, mudah dipindah ke server sekolah.
- **Ditolak**: satu database bersama dengan `school_id` (risiko data bocor antar sekolah);
  satu aplikasi dengan banyak database (migration lebih rumit). Evaluasi ulang jika pelanggan
  sudah banyak.

## D-003 (2026-11-10): Aturan login
- **Keputusan**: Murid login dengan NIS; guru dengan nomor induk; wali murid dengan nomor induk
  yang digenerate saat didaftarkan, dengan password awal acak dan wajib ganti di login pertama.
  Reset password oleh admin/tata usaha.
- **Alasan**: Wali murid SD sering tidak punya atau tidak mau memakai akun Google; tidak butuh email;
  seragam dengan guru dan murid.
- **Ditunda**: "Login dengan Google" sebagai tambahan (tabel identitas dipisah agar mudah ditambah).

## D-004 (2026-11-10): Development lokal, deploy ke Hostinger saat ada pembeli
- **Keputusan**: Development di laptop dengan Docker Compose. Server Hostinger (VPS) dipakai saat
  ada pembeli atau demo. Stack disiapkan agar siap deploy (image sama, konfigurasi lewat env,
  skrip tenant baru, backup).
- **Alasan**: Menghindari biaya server saat belum ada pelanggan. Kontrak promo Hostinger
  mewajibkan pembayaran jangka panjang dan harga perpanjangan lebih tinggi.
- **Catatan**: Latih proses deploy satu kali di VPS sementara sebelum pembeli pertama.

## D-005 (2026-11-10): Template surat HTML dulu, OCR belakangan
- **Keputusan**: Template surat dibuat manual dalam HTML (placeholder) dan bisa dicetak jadi PDF.
  OCR dipertimbangkan kemudian untuk pencarian arsip scan.
- **Alasan**: Lebih andal. Akurasi OCR pada surat resmi (stempel, tanda tangan) perlu diuji dengan
  contoh nyata sebelum diandalkan.

## D-006 (2026-11-10): Raport dimulai dari SD, dibuat konfigurabel per jenjang
- **Keputusan**: Sekolah pertama jenjang SD. Format raport berupa template konfigurasi per jenjang
  dalam satu database sekolah.
- **Alasan**: Mulai dari satu jenjang konkret, lalu perluas lewat konfigurasi.
- **Ditolak**: database terpisah per jenjang dalam satu sekolah (menyulitkan murid yang naik jenjang).

## D-007 (2026-11-10): Model jual dan garansi
- **Keputusan**: Langganan, garansi 1 tahun dengan maksimal 2 kali tambahan fitur/revisi.
- **Dampak**: `SPEC.md` memuat lingkup jelas per versi; revisi garansi dicatat di `CHANGELOG.md`.

## D-008 (2026-11-10): Absensi dicatat per hari
- **Keputusan**: Absensi harian, bukan per mata pelajaran.
- **Alasan**: Sesuai kebutuhan sekolah pertama (SD).

## D-009 (2026-11-10): Input massal CSV
- **Keputusan**: Sediakan impor CSV (murid, guru, wali, absensi), termasuk sebagai cadangan saat
  sistem tidak bisa dipakai.
- **Alasan**: Sekolah dengan 300 murid atau lebih tidak praktis input manual satu per satu.
- **Syarat**: validasi per baris, pratinjau, aman diulang, tercatat di log audit.

## D-010 (2026-11-10): Impor CSV lewat folder khusus
- **Keputusan (pemilik proyek)**: CSV boleh ditaruh di folder khusus yang dibaca web saat sistem online,
  lalu file dipindahkan keluar atau dihapus. Tujuan utama: cadangan saat sistem down (data dicatat di
  spreadsheet lalu diunggah setelah pulih).
- **Usulan tambahan (menunggu persetujuan)**: folder berada di volume di luar repo; file tampil sebagai
  antrean dengan pratinjau dan validasi; admin menyetujui sebelum disimpan; hasil ke `processed/` atau
  `failed/`. Alasan: mencegah data pribadi masuk git dan mencegah file salah mengubah data diam-diam.

## D-011 (2026-11-10): Struktur raport
- **Keputusan (pemilik proyek)**: mata pelajaran adalah data master; guru hanya mengisi nilai; dua jenis
  raport (tengah dan akhir semester); KKM per mata pelajaran diinput guru lebih dulu; peringkat murid
  ditentukan dari nilai.
- **Diputuskan (pemilik proyek)**: peringkat berdasarkan total nilai; cakupan per kelas dan per tingkat
  (gabungan kelas paralel, tidak dicampur antar tingkat); jika total sama, penentunya absensi dan
  aktivitas perpustakaan.
- **Diputuskan (pemilik proyek)**: dari absensi, hanya alpa yang dihitung sebagai pemisah.
- **Belum diputuskan**: ukuran aktivitas perpustakaan dan urutan pemisah, serta siapa yang melihat peringkat.

## D-012 (2026-11-11): Sakit dan izin harus bersurat, batas 3 hari
- **Keputusan (pemilik proyek)**: sakit dan izin berbeda dari alpa, tetapi agar sah harus ada surat. Jika
  surat tidak diberikan dalam 3 hari, dianggap alpa. Hanya alpa yang dihitung untuk pemisah peringkat.
- **Usulan (menunggu persetujuan)**: status yang dilaporkan disimpan apa adanya; status efektif dihitung
  dari ada tidaknya surat dan batas waktu, sehingga riwayat tidak hilang. Koreksi wali kelas tercatat
  di log audit.

## D-013 (2026-11-11): Surat sakit/izin berupa soft file yang dihapus berkala
- **Keputusan (pemilik proyek)**: surat dikirim sebagai soft file (diunggah wali murid lewat aplikasi),
  dan surat seorang murid dihapus setelah murid tersebut naik kelas/tingkat (bukan tiap semester).
- **Usulan (menunggu persetujuan)**: hanya file yang dihapus, catatan dan hasil verifikasi tetap; wali
  kelas memverifikasi surat; akses file dibatasi (wali pengunggah, wali kelas, admin); surat tidak
  masuk arsip persuratan 10 tahun; penghapusan dipicu aksi admin "proses
  kenaikan kelas". Alasan: surat dokter bisa memuat data kesehatan anak, dan alpa harus tetap
  dapat dibuktikan setelah file dihapus.

## D-014 (2026-11-11): ORM memakai TypeORM 1.0
- **Keputusan (pemilik proyek)**: TypeORM lewat `@nestjs/typeorm`.
- **Alasan**: saat dicek (November 2026), hanya TypeORM yang sudah di versi mayor stabil (1.0 rilis
  19 Mei 2026) dengan integrasi resmi dari Nest. Gaya dekorator mudah dibaca manual.
- **Ditolak**: Prisma (sedang transisi dari seri 7 ke 8, versi 8 masih release candidate); Drizzle
  (tag stabil di npm masih 0.x, 1.0 masih RC dan mengubah format folder migration). Upgrade besar
  keduanya bisa jatuh di tengah masa garansi sekolah pertama. Evaluasi ulang jika TypeORM bermasalah.
- **Catatan**: wajib Node.js 20+; pin versi persis; agent AI harus mengikuti API 1.0, bukan 0.3; buat
  uji kecil di tahap 0 (tabel pengguna, satu migration, satu seed). Penilaian ini berdasarkan dokumentasi
  dan kabar rilis, belum diuji langsung.

## D-015 (2026-11-11): Pengembangan dilanjutkan dengan agent AI Antigravity
- **Keputusan (pemilik proyek)**: memprioritaskan Antigravity untuk pengembangan.
- **Dampak**: instruksi agent dipindah ke `AGENTS.md` (format lintas alat), `CLAUDE.md` hanya penunjuk.
  Dokumen di repo adalah satu-satunya memori antar sesi dan antar alat. Karena modelnya berbeda,
  penanda [FAKTA]/[ASUMSI]/[TERBUKA] dijelaskan di `AGENTS.md`.
- **Catatan**: kuota gratis (mingguan) dan daftar model berubah-ubah; periksa di aplikasi.

## D-016 (2026-11-11): Pengelompokan tabel, struktur users, aturan auth, dan pnpm
- **Keputusan (pemilik proyek)**:
  1. Pengelompokan tabel di dalam satu database PostgreSQL dipisah menggunakan **schema PostgreSQL per modul** (mis. `core` untuk identitas/akses/audit, `academic`, `attendance`, `report_card`, `library`, dst.).
  2. Tabel `users` mengikuti draf saat ini di `ARCHITECTURE.md` 7.1 (`login_id` dan `password_hash` berada langsung di tabel `users`).
  3. Aturan auth di `SPEC.md` dan `ARCHITECTURE.md` disetujui menjadi **[FAKTA]**: wajib ganti password saat login pertama (`must_change_password`), reset password oleh admin tanpa email, satu akun wali bisa terhubung ke beberapa anak, penyimpanan token di cookie `httpOnly`, serta hashing password dengan algoritma standar (`argon2id` atau `bcrypt`).
  4. Package manager menggunakan **pnpm** (Node.js 20+).
- **Alasan**: Struktur database lebih rapi dan terisolasi per modul di dalam satu database; draf `users` saat ini lebih sederhana untuk MVP Tahap 0; `pnpm` efisien untuk monorepo (`apps/api`, `apps/web`) dengan lockfile yang di-pin.

## D-017 (2026-12-08): Finalisasi stack `apps/api` dan migration awal `core.users`
- **Keputusan**:
  1. `apps/api` memakai NestJS `12.6.3` (native ESM, TypeScript `6.0.2` dengan `module: nodenext`), `@nestjs/typeorm` `12.0.3`, TypeORM `1.1.4`, driver `pg` `8.23.1`, dan `argon2` `0.45.2` (argon2id), dikelola dengan `pnpm` `12.26.0` (versi di-pin persis).
  2. Migration `CreateCoreUsers1765156800000` disetujui sebagai skema awal `core.users` (membuat ekstensi `pgcrypto`, schema `core`, tabel `core.users`, constraint unik `login_id`, dan check `user_type`), dengan tabel riwayat migration `public.typeorm_migrations`.
  3. Uji kecil Tahap 0 dinyatakan lulus (`migration:run`, `migration:revert`, `migration:run` ulang, `seed:admin` idempoten, serta `GET /api/v1/health`), sehingga pilihan TypeORM 1.x menjadi final (memenuhi D-014).
- **Alasan**: Mengikuti paket stabil terbaru yang kompatibel dengan TypeORM 1.x dan Node.js 24, sambil menjaga seluruh perubahan skema melalui migration teruji dan tanpa secret di repo.

## D-018 (2026-12-09): Skema sesi/audit dan kebijakan keamanan modul `auth`
- **Keputusan**:
  1. Migration `CreateAuthSessionsAndAuditLogs1765243200000` menambah kolom `failed_login_attempts` dan `locked_until` pada `core.users` serta membuat `core.auth_sessions` dan `core.audit_logs`.
  2. Access token JWT (`900 detik` default) dan opaque refresh token (`7 hari` default, disimpan sebagai hash SHA-256 dan dibandingkan dengan `timingSafeEqual`) dikirim melalui cookie `httpOnly` (`SameSite=Lax`, `Secure` dari `COOKIE_SECURE`).
  3. Refresh token dirotasi setiap pemakaian; pemakaian ulang refresh token yang sudah dicabut memicu pencabutan seluruh sesi aktif milik pengguna tersebut.
  4. `JwtAuthGuard` memverifikasi sesi aktif di database dan memblokir endpoint modul (`403 PASSWORD_CHANGE_REQUIRED`) selama `must_change_password = true`, kecuali endpoint `/auth/me`, `/auth/change-password`, `/auth/refresh`, dan `/auth/logout`.
  5. Kunci akun sementara: `5` kali gagal login berurutan mengunci akun selama `15` menit (dikonfigurasi lewat env), ditambah rate limit IP via `@nestjs/throttler` (`10 req/menit` untuk login, `20 req/menit` untuk refresh). Password baru minimal `8` karakter (maksimal `128`).
- **Alasan**: Mengamankan sesi dengan rotasi dan pencabutan langsung di backend tanpa bergantung pada pembatasan UI, serta mencatat seluruh kejadian keamanan ke `core.audit_logs` tanpa menyimpan password/token.

## D-019 (2026-12-09): Skema hak akses (`core.roles`/`apps`) dan manajemen pengguna dasar
- **Keputusan**:
  1. Migration `CreateAccessTables1765246800000` membuat tabel `core.roles`, `core.user_roles`, `core.apps`, `core.role_app_access`, dan `core.user_app_access`.
  2. Seed awal (`seed:access` & `seed:admin`) mengisi 8 peran awal (`admin`, `kepala_sekolah`, `guru`, `wali_kelas`, `staff`, `pustakawan`, `murid`, `wali_murid`) dan 7 aplikasi portal; untuk Tahap 0 hanya `admin-users` yang aktif (`is_enabled = true`) dengan akses default ke peran `admin`, sedangkan modul lain mulai dari `is_enabled = false`.
  3. Aturan akses efektif dihitung di `AccessService` dan ditegakkan di backend melalui `RolesGuard` (`@RequireRoles`) serta `AppAccessGuard` (`@RequireApp`): `apps.is_enabled` dan (`role_app_access` atau `user_app_access.is_allowed = true`), kecuali ada `user_app_access.is_allowed = false`.
  4. Pembuatan user baru dan reset password oleh admin meng-generate password sementara acak 12 karakter (tanpa huruf/angka ambigu) dengan `must_change_password = true`, mengembalikannya satu kali di respons API agar admin dapat menyampaikannya ke pengguna (tanpa pernah dicatat di log), serta mencabut semua sesi aktif saat reset password atau penonaktifan akun.
- **Alasan**: Memastikan seluruh pengecekan hak akses ditegakkan di backend, memulai Tahap 0 dengan cakupan minimal (`admin-users`), dan menjaga keamanan akun tanpa ketergantungan email.

## D-020 (2026-12-09): Frontend `apps/web` memakai Nuxt 4, Tailwind CSS v4, dan Nitro API Proxy
- **Keputusan**:
  1. `apps/web` memakai Nuxt `4.7.1` (struktur `app/`), Vue `3.5.47`, dan Tailwind CSS `4.3.5` (`@tailwindcss/vite`), dengan versi di-pin persis di `pnpm-lock.yaml`.
  2. Seluruh permintaan `/api/v1/**` dari browser maupun SSR Nuxt diproksikan lewat Nitro server route (`apps/web/server/routes/api/v1/[...].ts`) memakai `runtimeConfig.apiBaseUrl` (`NUXT_API_BASE_URL`).
  3. Nama sekolah dan warna utama dibaca dari `runtimeConfig.public` (`NUXT_PUBLIC_SCHOOL_NAME`, `NUXT_PUBLIC_PRIMARY_COLOR`), tanpa hardcode identitas sekolah di kode.
  4. Ditambahkan endpoint `GET /api/v1/access/users/:userId/apps` pada modul `access` agar modal manajemen akses membaca override yang sudah tersimpan sebelum menyimpan perubahan.
- **Alasan**: Proxy Nitro menjaga komunikasi frontend-API tetap *same-origin* sehingga cookie `httpOnly` bekerja identik pada dev laptop maupun container produksi tanpa perlu *rebuild* image saat `NUXT_API_BASE_URL` berubah.

## D-021 (2026-12-09): Konfigurasi per sekolah di `infra/tenants/<sekolah>/tenant.json`
- **Keputusan**:
  1. Setiap sekolah dikonfigurasi lewat folder `infra/tenants/<TENANT_CODE>/` berisi `tenant.json` (kode, nama, `levelCode`, `domain`, `primaryColor`, `logoFile`, `enabledApps`, serta opsi raport) dan aset logo (mis. `logo.svg`). Contoh generik `example-sd` disediakan di repo.
  2. `apps/api` membaca `tenant.json` lewat `tenant.config.ts` (berdasarkan `TENANT_CODE` atau `TENANT_DIR`) dengan validasi path logo anti-*path traversal*, dan mengekspor endpoint publik `GET /api/v1/tenant` serta `GET /api/v1/tenant/logo`.
  3. `seed:access` menyinkronkan `enabledApps` dari `tenant.json` ke kolom `core.apps.is_enabled`.
  4. `apps/web` mengambil branding dinamis via `useTenant()` (`GET /api/v1/tenant`) dengan fallback ke `runtimeConfig.public`.
- **Alasan**: Memastikan tidak ada hardcode nama atau aturan satu sekolah di kode aplikasi, dan perbedaan modul aktif/branding per sekolah cukup diubah lewat folder tenant dan seed.

## D-022 (2026-12-09): Container produksi (`Dockerfile`, `compose.prod.yml`, `Caddyfile`) dan `new-tenant.sh`
- **Keputusan**:
  1. `apps/api/Dockerfile` dan `apps/web/Dockerfile` memakai multi-stage build berbasis `node:24-slim` dengan `pnpm` `12.26.0` di tahap builder dan user non-root `node` di tahap runtime; folder `infra/tenants` di-mount read-only ke `/app/infra/tenants` sehingga satu image dipakai lintas sekolah.
  2. `infra/docker/compose.prod.yml` dan `infra/docker/Caddyfile` memakai Caddy (`caddy:2-alpine`) untuk HTTPS otomatis, mengarahkan `/api/v1/*` ke `api:3001` dan rute lainnya ke `web:3000`.
  3. `infra/scripts/new-tenant.sh` menyiapkan folder konfigurasi tenant (menyalin `example-sd` jika baru), memastikan PostgreSQL `healthy` dan database target tersedia, lalu menjalankan migration (`typeorm/cli.js`) serta seed admin awal (`seed-admin.js`) lewat container `api`.
- **Alasan**: Menghindari perbedaan environment antara dev dan VPS produksi, menjaga image tetap kecil tanpa devDependencies/secret, dan mempermudah provisioning sekolah baru secara berulang.

## D-023 (2026-12-09): Nama proyek dan paket monorepo menjadi `widyakala`
- **Keputusan**: Mengubah nama proyek/monorepo dari `school-app` menjadi **`widyakala`** (`@widyakala/api`, `@widyakala/web`, Docker Compose `name: widyakala`, image `widyakala-api` / `widyakala-web`).
- **Alasan**: Menghindari bentrok nama dengan aplikasi sekolah yang sudah beredar di web dan memberi identitas merek yang khas untuk sistem pendidikan Indonesia.

## D-024 (2026-12-10): Struktur Data Induk Tahap 1A dan aturan semester/wali/murid
- **Keputusan**:
  1. Tahap 1A membuat schema PostgreSQL `academic` dengan tabel `academic_years`, `semesters`, `subjects`, `classes`, dan `class_subjects` (migration `CreateAcademicStructure1765333200000`).
  2. Sistem memakai **2 semester per tahun ajaran** (`Ganjil` dan `Genap`, dibuat otomatis saat tahun ajaran dibuat), dan pada satu waktu maksimal hanya **1 tahun ajaran** dan **1 semester** yang aktif (ditegakkan dengan *partial unique index* di PostgreSQL).
  3. Format `login_id` wali murid ditetapkan acak unik `W-XXXXXX` (tidak diturunkan dari NIS murid), dan data `students` tetap minimal (`birth_date`, `gender` opsional).
- **Alasan**: Menjamin konsistensi periode aktif di database, melindungi privasi murid, dan menghindari prediksi urutan nomor induk wali.

## D-025 (2026-12-10): Batas ubah password mandiri 3 kali dan login tidak peka huruf besar/kecil
- **Keputusan**:
  1. Menambah kolom `password_change_count integer NOT NULL DEFAULT 0` pada `core.users` (migration `AddPasswordChangeCountToUsers1765336800000`).
  2. Ubah password mandiri oleh pengguna dibatasi maksimal **3 kali** (ditegakkan di backend `AuthService.changePassword`). Ganti password wajib awal (`must_change_password = true`) tidak mengurangi kuota, dan reset password oleh admin mengatur ulang kuota menjadi `0`.
  3. Pencarian `login_id` saat login bersifat *case-insensitive* (`LOWER(login_id)`) agar input huruf kapital pada formulir login tetap cocok dengan akun yang ada.
- **Alasan**: Mencegah penyalahgunaan perubahan password berulang oleh pengguna, tetap memungkinkan pemulihan oleh admin, dan mendukung input ID login huruf kapital tanpa memutus akun yang sudah terdaftar.

## D-026 (2026-12-10): Skema Data Orang & Penempatan Kelas (Tahap 1B)
- **Keputusan**: Menambah 5 tabel pada schema `academic` lewat migration `CreateAcademicPeopleAndEnrollments1765340400000`:
  - `students` (`user_id` PK/FK `core.users`, `birth_date` null, `gender` `'L'|'P'|null`)
  - `teachers` (`user_id` PK/FK `core.users`)
  - `guardians` (`user_id` PK/FK `core.users`, `phone` null; `login_id` akun di-generate acak unik `W-XXXXXX`)
  - `student_guardians` (PK komposit `student_id, guardian_id`, `relation` default `'Wali'`)
  - `class_students` (`id` UUID PK, `class_id`, `student_id`, `joined_on`, `left_on` null, plus *partial unique index* aktif `(class_id, student_id) WHERE left_on IS NULL`; layanan backend juga memastikan 1 murid hanya aktif di 1 kelas per tahun ajaran).
- **Alasan**: Mematuhi prinsip minimisasi data anak, mendukung banyak anak per satu akun wali, dan menjaga riwayat perpindahan kelas tanpa menghapus jejak data historis.

## D-027 (2026-12-10): Schema `imports` untuk impor massal CSV data induk (Tahap 1C)
- **Keputusan**: Menambah schema PostgreSQL `imports` dengan tabel `import_batches` (migration `CreateImportsSchema1765344000000`) untuk mencatat setiap riwayat impor CSV (`students`, `teachers`, `guardians`), jumlah baris dibuat/dilewati/gagal, serta `error_report` JSONB. Impor memakai alur dua langkah (pratinjau + validasi lalu simpan), bersifat idempoten untuk baris duplikat (melewati NIS/ID yang sudah ada), dan mengembalikan daftar kredensial sementara akun baru untuk diunduh admin.
- **Alasan**: Memenuhi kebutuhan cadangan input massal dari spreadsheet (`SPEC.md` 5.5) secara aman, teraudit, dan dapat diulang tanpa menggandakan akun.

## D-028 (2026-12-10): Aturan 3 hari sekolah untuk surat sakit/izin, format raport awal, dan schema `attendance` (Tahap 2A)
- **Keputusan**:
  1. Batas unggah surat sakit/izin ditetapkan **3 hari sekolah (Senin–Jumat)** dihitung inklusif dari hari pertama sakit/izin (contoh: sakit hari Jumat → batas unggah hari Selasa).
  2. Komponen raport SD awal memakai format generik (KKM, nilai angka tengah semester, nilai angka akhir semester, catatan wali kelas, rekap absensi, serta peringkat per kelas dan per tingkat) dan dapat disesuaikan saat contoh raport resmi tersedia.
  3. Menambah schema PostgreSQL `attendance` dengan tabel `attendance_records` dan `attendance_excuse_files` (migration `CreateAttendanceSchema1765347600000`). File lampiran surat disimpan di volume non-publik (`data/excuses/`, tidak masuk git) dan hanya diakses lewat endpoint terautentikasi.
- **Alasan**: Menghindari kewajiban unggah surat di hari libur akhir pekan, menjaga kerahasiaan dokumen medis/izin anak, dan membuka jalan bagi tahap 2B (raport) yang memakai rekap alpa dari modul absensi.

## D-029 (2026-12-10): Skema Raport Digital, KKM, Peringkat, dan Snapshot Final (Tahap 2B)
- **Keputusan**: Menambah schema PostgreSQL `report_card` dengan tabel `subject_kkm`, `grading_periods`, `grade_entries`, dan `report_cards` (migration `CreateReportCardSchema1765351200000`).
  1. KKM wajib diatur per mapel/tingkat/tahun ajaran sebelum nilai dapat diinput.
  2. Peringkat dihitung berdasarkan total nilai (tertinggi lebih baik) dengan pemisah jumlah `alpa` dari modul `attendance` (terkecil lebih baik), terpisah untuk peringkat per kelas dan peringkat per tingkat (gabungan kelas paralel pada tingkat yang sama, tidak dicampur antar tingkat).
  3. Finalisasi raport menyimpan `snapshot` JSONB (nilai, KKM, rekap absensi, catatan wali, peringkat) agar raport cetak tidak berubah jika data induk berubah di kemudian hari.
- **Alasan**: Menegakkan aturan bisnis raport (`SPEC.md` 5.3) di backend sekaligus menjaga integritas arsip raport per periode tengah dan akhir semester.

## D-030 (2026-12-10): Skema Inventaris, Kebutuhan Barang, dan Sewa Ruangan (Tahap 3)
- **Keputusan**: Menambah schema PostgreSQL `inventory` dengan 4 tabel (`rooms`, `items`, `procurement_requests`, `room_rentals`) lewat migration `CreateInventorySchema1765354800000`.
  1. Setiap barang mencatat lokasi ruangan (opsional), jumlah stok, stok minimum, satuan, dan kondisi (`baik`, `rusak_ringan`, `rusak_berat`).
  2. Pengajuan kebutuhan barang baru mendukung alur status `pending` → `approved`/`rejected` → `fulfilled`.
  3. Penyewaan ruangan untuk event hanya berlaku pada ruangan bertanda `is_rentable = true` dan divalidasi anti-bentrok jadwal saat disetujui (`approved`).
- **Alasan**: Memenuhi lingkup Tahap 3 (`SPEC.md` 5.4) secara modular di schema terpisah tanpa mencampur tabel sarana dengan tabel akademik.

## D-030 (2026-12-10): Penghapusan akun oleh admin (tahap pengembangan) & rencana persetujuan Kepala Sekolah
- **Keputusan (pemilik proyek)**:
  1. Selama tahap pengembangan, admin dapat menghapus permanen semua tipe akun (`DELETE /api/v1/users/:id`) beserta data terkaitnya melalui relasi `ON DELETE CASCADE` yang sudah ada, dengan pengaman di backend: tidak dapat menghapus akun sendiri dan tidak dapat menghapus satu-satunya admin aktif tersisa.
  2. Sebelum penghapusan dieksekusi, sistem mengumpulkan ringkasan jumlah data terkait (penempatan kelas, relasi wali, absensi, surat izin, nilai, raport, kelas wali, mapel ajar) untuk dicatat ke `core.audit_logs` (`users.deleted`), serta membersihkan file fisik surat sakit/izin milik murid di `data/excuses/`.
  3. **Rencana saat produksi**: ketika aplikasi sudah berjalan di sekolah, penghapusan akun wajib melampirkan log data terkait user tersebut dan memerlukan **persetujuan Kepala Sekolah** sebelum penghapusan dijalankan.
- **Alasan**: Memudahkan pembersihan akun uji coba/salah buat selama pengembangan tanpa meninggalkan file yatim di disk, sambil menyiapkan jejak audit terstruktur sebagai fondasi alur persetujuan Kepala Sekolah sebelum rilis produksi.

## D-031 (2026-12-10): Pemisahan ruang kerja Panel Admin (`/admin/**`) dan Portal Pengguna (`/`)
- **Keputusan (pemilik proyek)**:
  1. Panel kerja Admin dipisahkan di dalam `apps/web` memakai layout tersendiri (`layouts/admin.vue` dengan sidebar administrasi dan beranda `/admin`), terpisah dari Portal Pengguna (`layouts/default.vue` dan `/`) yang dipakai guru, staff, murid, dan wali murid.
  2. Kartu modul `admin-users` disembunyikan dari Portal Pengguna (`/`). Akun ber-peran `admin` mendapat tombol **"Panel Admin"** di header Portal Pengguna dan tautan **"Buka Portal Pengguna"** di sidebar Panel Admin.
  3. Setelah login / ganti password, akun admin murni diarahkan otomatis ke `/admin`, sedangkan akun operasional (termasuk admin yang merangkap peran lain) diarahkan ke `/`. Rute `/admin/**` dijaga di middleware frontend (`auth.global.ts`) di samping guard backend `@RequireRoles('admin')`.
- **Alasan**: Memisahkan fokus kerja administrasi sistem dari operasional harian sekolah tanpa memecah container web, domain, atau mekanisme satu login.

## D-032 (2026-12-10): Sembunyikan modul yang tidak diperuntukkan bagi peran di Portal Pengguna
- **Keputusan (pemilik proyek)**: Portal Pengguna (`/`) hanya menampilkan kartu modul yang aktif pada konfigurasi sekolah (`isEnabled`) dan memang diizinkan bagi peran/pengguna tersebut (`isAllowed`). Modul di luar hak akses pengguna disembunyikan seluruhnya.
- **Alasan**: Membuat tampilan portal lebih ringkas, fokus, dan tidak membingungkan pengguna dengan kartu modul yang terkunci.

## D-033 (2026-12-10): Skema Perpustakaan dan integrasi pemisah peringkat raport (Tahap 4)
- **Keputusan**: Menambah schema PostgreSQL `library` dengan 3 tabel (`books`, `book_loans`, `reading_logs`) lewat migration `CreateLibrarySchema1765358400000`.
  1. Katalog membedakan buku `lama` dan `baru`, serta melacak `total_copies` dan `available_copies` secara transaksional saat pinjam/kembali.
  2. Aktivitas perpustakaan murid (jumlah peminjaman + catatan bacaan pada tahun ajaran terkait) diintegrasikan sebagai pemisah peringkat raport tingkat kedua setelah jumlah `alpa` (`totalScore` DESC → `alpaCount` ASC → `libraryActivityCount` DESC).
- **Alasan**: Memenuhi kebutuhan modul perpustakaan (`SPEC.md` 5.4) sekaligus mengaktifkan aturan pemisah peringkat raport berbasis literasi (`SPEC.md` 5.3).

## D-034 (2026-12-10): Skema Persuratan & Arsip 10 Tahun (Tahap 5)
- **Keputusan**: Menambah schema PostgreSQL `correspondence` dengan 3 tabel (`letter_templates`, `letters`, `archives`) lewat migration `CreateCorrespondenceSchema1765362000000`.
  1. Template surat memakai teks/HTML dengan variabel placeholder (`{{nama_sekolah}}`, `{{nomor_surat}}`, `{{tanggal_surat}}`, `{{penerima}}`, `{{perihal}}`).
  2. Surat resmi memiliki alur status `draft` → `pending_approval` → `approved`/`rejected` (oleh `kepala_sekolah` atau `admin`) → `archived`.
  3. File arsip PDF/gambar disimpan di volume non-publik `data/archives/` terpisah dari database (`ARCHITECTURE.md` 7.0); database menyimpan metadata, checksum SHA-256, dan masa retensi bawaan **10 tahun** (`retention_until`).
- **Alasan**: Memenuhi kebutuhan persuratan, persetujuan Kepala Sekolah, dan pengarsipan jangka panjang 10 tahun (`SPEC.md` 3 & 5.4) tanpa membebani database PostgreSQL dengan blob biner.

## D-035 (2026-12-10): Skema Profil Sekolah, PPDB & Info Lowongan Kerja (Tahap 6)
- **Keputusan**: Menambah schema PostgreSQL `public_site` dengan 3 tabel (`school_profile` singleton `id=1`, `ppdb_applications`, `job_vacancies`) lewat migration `CreatePublicSiteSchema1765365600000`.
  1. Endpoint publik (`/api/v1/public/*`) terbuka tanpa login untuk membaca profil sekolah, daftar lowongan aktif, mengirim pendaftaran PPDB, dan mengecek status pendaftaran tunggal lewat kode registrasi (`PPDB-YYYY-NNNN`) tanpa mengekspos data pendaftar lain (privasi data anak).
  2. Endpoint pengelolaan (`/api/v1/public-site/*`) dilindungi `JwtAuthGuard`, `RolesGuard`, dan `AppAccessGuard('public-site')` untuk admin, staff, dan kepala sekolah.
  3. Halaman publik berada di `/school` (layout publik tanpa login), sementara dasbor pengelolaannya berada di `/public-site`.
- **Alasan**: Memenuhi lingkup Tahap 6 (`SPEC.md` 5.4) dengan pemisahan tegas antara akses publik dan pengelolaan internal serta tanpa hardcode informasi sekolah di kode.

## D-036 (2026-12-10): Alur Persetujuan Kepala Sekolah untuk Penghapusan Akun (`core.user_deletion_requests`)
- **Keputusan**: Menambah tabel `core.user_deletion_requests` lewat migration `CreateUserDeletionRequests1765369200000` untuk mengimplementasikan rencana produksi `D-030`.
  1. Admin mengajukan permohonan hapus akun (`POST /api/v1/user-deletion-requests`) dengan alasan wajib; sistem otomatis melampirkan snapshot `related_data_summary` (jumlah data kelas, wali, absensi, surat izin, nilai, raport, mapel ajar).
  2. Kepala Sekolah (`kepala_sekolah`) meninjau ringkasan data terkait dan memutuskan `approved` atau `rejected` (`POST /api/v1/user-deletion-requests/:id/decide`); bila disetujui, sistem mengeksekusi penghapusan permanen beserta pembersihan file fisik surat izin dan mencatat jejak di `core.audit_logs`, sementara riwayat permohonan tetap tersimpan (`target_user_id ON DELETE SET NULL`).
- **Alasan**: Memastikan penghapusan akun pada operasional produksi memiliki kontrol dua pihak (*four-eyes principle*) dan jejak audit yang tidak hilang meski akun target telah dihapus.

## D-037 (2026-12-11): Dukungan Multi-Jenjang Dinamis (`levelCode`)
- **Keputusan**:
  1. `PATCH /api/v1/tenant` kini menerima `levelCode` (opsional, maks. 16 karakter alfanumerik/tanda hubung) dan menyimpannya ke `tenant.json` serta state `TenantService` secara langsung tanpa restart server.
  2. `TenantModule` dijadikan `@Global()` dan diekspor agar `AcademicStructureService`, `CorrespondenceService`, dan `PublicSiteService` selalu membaca nama & jenjang sekolah terkini dari `TenantService`.
  3. Antarmuka admin (**Identitas Sekolah**) menyediakan pilihan jenjang standar (`PAUD`, `TK`, `RA`, `SD`, `MI`, `SMP`, `MTs`, `SMA`, `MA`, `SMK`, `SLB`, `PKBM`) maupun kode jenjang kustom, serta menyesuaikan bawaan tingkat kelas & KKM secara otomatis.
- **Alasan**: Memungkinkan aplikasi dipakai oleh semua jenjang pendidikan dan diganti sewaktu-waktu lewat pengaturan identitas sekolah tanpa mengubah kode.

## D-038 (2026-12-11): Rentang tanggal per semester & aktivasi otomatis
- **Keputusan**: Menambah kolom `starts_on` dan `ends_on` (nullable `date`, dengan check `starts_on < ends_on`) pada `academic.semesters` lewat migration `AddDatesToAcademicSemesters1765372800000`, serta endpoint `PATCH /api/v1/academic/years/:id` untuk mengedit tahun ajaran dan jadwal semester Ganjil/Genap. Ketika tanggal hari ini (zona waktu `Asia/Jakarta`) berada dalam rentang `starts_on..ends_on` suatu semester, sistem otomatis mengaktifkan semester dan tahun ajaran tersebut.
- **Alasan**: Menghindari pergantian semester yang terlewat secara manual saat memasuki periode baru, sambil tetap menjaga kompatibilitas data semester lama yang belum memiliki tanggal.

## Keputusan tertunda
- Kebijakan retensi backup.
- Kurikulum SD dan komponen nilai raport (pemilik belum punya contoh raport).
- Ukuran aktivitas perpustakaan sebagai pemisah dan cara hitung 3 hari (kalender atau hari sekolah).
- Retensi salinan file surat di backup dan pemindaian malware unggahan.
