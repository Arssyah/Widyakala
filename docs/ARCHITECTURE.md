# ARCHITECTURE: Aplikasi Sekolah Terpadu

> Mencerminkan kondisi **terkini**. Jika arsitektur berubah, tulis ulang bagian terkait dan catat
> alasannya di `DECISIONS.md`. Terakhir diperbarui: 2026-11-10

Legenda: **[FAKTA]** dari pemilik proyek, **[ASUMSI]** usulan yang belum dikonfirmasi,
**[TERBUKA]** belum diputuskan.

## 1. Prinsip

1. Satu repo (monorepo), satu aplikasi API (modular monolith), satu aplikasi web.
2. Satu sekolah = satu instalasi penuh = satu database. **[FAKTA]**
3. Perbedaan antar sekolah hanya lewat konfigurasi, tidak ada nama atau aturan khusus sekolah di kode.
4. Semua konfigurasi lewat environment variable atau file tenant. Tidak ada secret di repo.
5. Skema DB hanya berubah lewat migration yang bisa dijalankan ulang pada database kosong.
6. Kode kecil, modular, dan mudah dibaca manual. Komentar menjelaskan "kenapa".

## 2. Stack

| Bagian | Pilihan | Status |
|---|---|---|
| Backend | NestJS | [FAKTA] |
| Frontend | Nuxt.js | [FAKTA] |
| Database | PostgreSQL | [FAKTA] |
| Auth | Buatan sendiri (tanpa Keycloak) | [FAKTA] |
| Dilarang | PHP | [FAKTA] |
| Container | Docker Compose (dev dan produksi) | [FAKTA] |
| Reverse proxy + HTTPS | Caddy atau Nginx | [ASUMSI] |
| ORM dan migration | TypeORM 1.0 (`@nestjs/typeorm`), Node.js 20+ | [FAKTA] |

**ORM [FAKTA]**: TypeORM 1.0 (library untuk mengakses database lewat kode, bukan SQL mentah), dipilih
pemilik proyek pada 2026-11-11 (lihat `DECISIONS.md` D-014). Syarat: Node.js 20 atau lebih baru.
Banyak contoh dan tutorial berasal dari era 0.3 dan dapat memuat API yang sudah dihapus di 1.0;
ikuti dokumentasi dan upgrade guide 1.0. **[ASUMSI]** Di tahap 0 dibuat uji kecil (tabel pengguna,
satu migration, satu seed) sebelum pilihan dianggap final.

## 3. Gambaran sistem

```
Browser (guru / murid / wali / staff / admin)
        |  HTTPS
   [ Caddy ]  -- reverse proxy + sertifikat
        |
   +----+-----------------+
   |                      |
 [ Nuxt web ]        [ NestJS API ]  -- /api/v1
                          |
                    [ PostgreSQL ]   (1 database per sekolah)
                          |
                  [ volume arsip ]   (file surat, scan, PDF)
```

Satu instalasi seperti ini dijalankan per sekolah (pola "satu instalasi per sekolah").

## 4. Struktur folder

```
widyakala/
├── AGENTS.md
├── CHANGELOG.md
├── docs/
│   ├── SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── TODO.md
│   ├── DEPLOY.md                 # checklist deploy ke Hostinger
│   └── MIGRATION-TO-CLIENT.md    # pindah ke server sekolah
├── infra/
│   ├── docker/
│   │   ├── compose.yml
│   │   ├── compose.dev.yml
│   │   ├── compose.prod.yml
│   │   └── Caddyfile
│   ├── scripts/
│   │   ├── new-tenant.sh         # sekolah baru: DB, migration, seed
│   │   ├── backup.sh
│   │   └── restore.sh
│   └── tenants/
│       └── <nama-sekolah>/       # konfigurasi per sekolah
├── apps/
│   ├── api/                      # NestJS
│   │   └── src/
│   │       ├── common/           # guard, filter, pagination, util
│   │       ├── config/           # baca env + konfigurasi tenant
│   │       ├── database/migrations/
│   │       └── modules/
│   │           ├── auth/
│   │           ├── users/
│   │           ├── access/       # peran dan akses aplikasi
│   │           ├── academic/     # tahun ajaran, kelas, mapel
│   │           ├── attendance/
│   │           ├── report-card/
│   │           ├── imports/      # impor CSV (murid, guru, wali, absensi)
│   │           └── (inventory, library, correspondence, public-site menyusul)
│   └── web/                      # Nuxt
│       ├── pages/
│       ├── components/
│       └── composables/
└── README.md
```

Di dalam tiap modul NestJS: `controller`, `service`, `dto`, `entities`, dan test. Satu file satu
tanggung jawab, usahakan di bawah sekitar 300 baris.

## 5. Multi-tenancy **[FAKTA + ASUMSI]**

- **[FAKTA]** 1 sekolah = 1 database.
- **[ASUMSI]** Pola "satu instalasi per sekolah": tiap sekolah punya stack Docker sendiri. Alasan:
  isolasi data terkuat, kode paling sederhana (tanpa `school_id` di setiap tabel), mudah dipindah
  ke server sekolah.
- Konfigurasi sekolah ada di `infra/tenants/<nama-sekolah>/`: nama, logo, warna, modul aktif, template
  raport, domain. Kode inti tidak boleh bergantung pada nama sekolah tertentu.
- **Risiko**: versi tiap sekolah bisa berbeda. Mitigasi: tag git per rilis, image bertanda versi,
  `CHANGELOG.md`.
- Jika pelanggan sudah belasan, evaluasi ulang ke pola satu aplikasi dengan banyak database.

## 6. Autentikasi dan hak akses

### Alur
1. Login dengan `login_id` + password (NIS / nomor induk guru / nomor induk wali).
2. API memverifikasi hash password, lalu menerbitkan access token berumur pendek dan refresh token.
3. **[FAKTA]** Token disimpan dalam cookie `httpOnly` oleh Nuxt, bukan di localStorage.
4. Refresh token disimpan sebagai hash di tabel sesi, dirotasi tiap dipakai, dan bisa dicabut.
5. Setiap request dicek di backend: pengguna aktif, aplikasi diizinkan, dan izin sesuai peran.

### Keamanan **[FAKTA]**
- Hash password dengan algoritma standar (argon2id atau bcrypt) lewat library teruji. Tidak membuat
  kriptografi sendiri.
- Batasi percobaan login (rate limiting) dan kunci sementara setelah gagal berulang.
- `must_change_password = true` untuk password awal acak; wajib ganti di login pertama.
- Password awal acak, tidak diturunkan dari data murid. Nomor induk wali tidak diturunkan dari NIS.
- Log audit untuk login, reset password, perubahan peran/akses, dan perubahan nilai.
- Tabel `users` mengikuti draf 7.1 untuk Tahap 0 (`login_id` dan `password_hash` di tabel `users`;
  lihat D-016).

### Modul auth sebagai batas
Semua kode auth ada di modul `auth` dan memakai format token standar (JWT). Jika kelak dibutuhkan
SSO ke sistem lain, penggantian terlokalisasi di modul ini.

## 7. Draf skema database tahap 0-2 **[DRAF, belum final]**

Catatan: ini draf konseptual (PostgreSQL). Nama kolom dan tipe dapat berubah saat migration pertama
ditulis. Setiap perubahan setelah itu wajib lewat migration + catatan di `DECISIONS.md`.
`login_id` menyimpan NIS (murid), nomor induk (guru), atau nomor induk generate (wali).

### 7.0 Pengorganisasian database **[FAKTA]**

- Satu database per sekolah memuat **semua modul** (surat, perpustakaan, inventaris, dst.), bukan
  database terpisah per modul. Alasan: modul saling merujuk (peminjaman buku merujuk murid, nilai
  merujuk kelas), dan database terpisah menghilangkan foreign key, join, dan transaksi lintas modul,
  serta melipatgandakan backup dan migration.
- Pengguna adalah inti: modul lain hanya menyimpan `users.id`, tidak menyalin data pengguna.
- **[FAKTA]** Pengelompokan tabel per modul menggunakan **schema PostgreSQL per modul** (mis. `core`
  untuk identitas/akses/audit, `academic`, `attendance`, `report_card`, `library`, dst.; lihat D-016).
- File arsip (scan, PDF) disimpan di volume terpisah; database hanya menyimpan metadata (path,
  checksum, tanggal).

### 7.1 Tahap 0: identitas dan akses

```sql
users (
  id uuid pk,
  login_id text unique not null,
  user_type text not null,            -- student | teacher | guardian | staff | admin
  full_name text not null,
  password_hash text not null,
  must_change_password boolean not null default true,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz, updated_at timestamptz
)

roles (id uuid pk, code text unique, name text)           -- guru, wali_kelas, staff, pustakawan, admin, ...
user_roles (user_id fk, role_id fk, primary key (user_id, role_id))

apps (id uuid pk, code text unique, name text, is_enabled boolean)
                                                          -- is_enabled = modul aktif untuk sekolah ini
role_app_access (role_id fk, app_id fk, primary key (role_id, app_id))
user_app_access (user_id fk, app_id fk, is_allowed boolean, primary key (user_id, app_id))
                                                          -- pengecualian per pengguna

auth_sessions (
  id uuid pk, user_id fk, refresh_token_hash text,
  expires_at timestamptz, revoked_at timestamptz,
  ip text, user_agent text, created_at timestamptz
)

audit_logs (
  id uuid pk, actor_user_id fk null, action text,
  entity text, entity_id text, meta jsonb, created_at timestamptz
)
```

Aturan akses efektif: aplikasi diizinkan jika `apps.is_enabled` dan (ada di `role_app_access` untuk
salah satu peran pengguna **atau** `user_app_access.is_allowed = true`), kecuali ada
`user_app_access.is_allowed = false` yang mengecualikan.

### 7.2 Tahap 1: data induk

```sql
academic_years (id uuid pk, name text, starts_on date, ends_on date, is_active boolean)
semesters      (id uuid pk, academic_year_id fk, name text, is_active boolean)   -- [FAKTA] 2 semester (Ganjil/Genap), maks 1 aktif

classes (
  id uuid pk, academic_year_id fk, name text,
  level_code text,                    -- SD | SMP | SMA | SMK (konfigurabel)
  grade_number int,
  homeroom_teacher_id fk null         -- users.id (guru)
)

students   (user_id pk fk users, birth_date date null, gender text null)       -- hanya data yang perlu
teachers   (user_id pk fk users)
guardians  (user_id pk fk users, phone text null)
student_guardians (student_id fk, guardian_id fk, relation text, primary key (student_id, guardian_id))

class_students (class_id fk, student_id fk, joined_on date, left_on date null)
subjects       (id uuid pk, code text, name text, level_code text)
class_subjects (id uuid pk, class_id fk, subject_id fk, teacher_id fk)
```

Data murid sengaja minimal (prinsip minimisasi data). Tambahkan kolom hanya jika ada kebutuhan
fungsional yang jelas.

### 7.3 Tahap 2: absensi dan raport

```sql
attendance_records (
  id uuid pk, class_id fk, student_id fk, date date,
  status text,                        -- hadir | sakit | izin | alpa
  excuse_due_on date null,            -- sakit/izin: tanggal + 3 hari
  excuse_status text null,            -- none | submitted | approved | rejected
  excuse_submitted_at timestamptz null,
  excuse_verified_by fk null, excuse_verified_at timestamptz null,
  note text null, recorded_by fk, created_at timestamptz,
  unique (student_id, date)
)                                     -- [FAKTA] harian (bukan per mata pelajaran); [ASUMSI] per kelas

attendance_excuse_files (
  id uuid pk, attendance_record_id fk,
  storage_path text, mime_type text, size_bytes int,
  uploaded_by fk, uploaded_at timestamptz,
  deleted_at timestamptz null         -- file dihapus; baris tetap sebagai catatan
)                                     -- [FAKTA] soft file diunggah wali; [ASUMSI] volume non-publik

subject_kkm (
  id uuid pk, subject_id fk, grade_number int, academic_year_id fk,
  kkm numeric(5,2), set_by fk, updated_at timestamptz,
  unique (subject_id, grade_number, academic_year_id)
)                                     -- [FAKTA] KKM diinput guru; [ASUMSI] per mapel per tingkat per tahun ajaran agar kelas paralel konsisten

grading_periods (
  id uuid pk, semester_id fk, period text,   -- mid | final
  input_opens_on date, input_closes_on date, is_locked boolean
)                                     -- [ASUMSI] admin membuka/menutup input nilai

grade_entries (
  id uuid pk, semester_id fk, class_subject_id fk, student_id fk,
  period text,                        -- mid | final (tengah / akhir semester)
  score numeric(5,2) null, descriptive_note text null,
  entered_by fk, updated_at timestamptz,
  unique (semester_id, class_subject_id, student_id, period)
)

report_card_templates (
  id uuid pk, level_code text, name text,
  config jsonb                        -- komponen nilai, urutan, teks tetap per jenjang
)

report_cards (
  id uuid pk, semester_id fk, student_id fk, class_id fk, template_id fk,
  period text,                        -- mid | final
  homeroom_note text null,
  status text,                        -- draft | final
  finalized_at timestamptz null, finalized_by fk null,
  snapshot jsonb null                 -- nilai, KKM, dan peringkat saat final, agar tidak berubah belakangan
)
```

**Status efektif absensi** **[ASUMSI]**: sakit/izin dianggap alpa jika `excuse_status` = `rejected`, atau
jika `excuse_status` kosong/`none` dan batas `excuse_due_on` sudah lewat. Surat yang diunggah sebelum
batas (`submitted`) menunggu verifikasi wali kelas; `approved` berarti sah. Status efektif dihitung (view atau fungsi), tidak menimpa `status`,
sehingga catatan asli tetap ada. Koreksi oleh wali kelas dengan alasan dan
log audit. Hitungan alpa untuk pemisah peringkat memakai status efektif, dan snapshot raport
membekukan hasilnya saat final.

**Surat sakit/izin (soft file)**: **[FAKTA]** diunggah wali murid lewat aplikasi dan dihapus otomatis setelah
murid naik kelas (tingkat), bukan tiap semester. **[ASUMSI]** Disimpan di volume non-publik dengan nama acak
dan hanya dilayani lewat API yang memeriksa hak akses (wali yang mengunggah, wali kelas, admin). Hanya
file yang dihapus; baris `attendance_excuse_files` (`deleted_at`), `excuse_status`, dan log audit tetap
ada. Penghapusan dijalankan aksi admin "proses kenaikan kelas", bukan jam
terjadwal, hanya untuk murid yang diproses naik kelas, agar tidak mendahului finalisasi raport.
Murid yang tidak naik kelas: file tetap sampai ia naik kelas. Surat ini tidak masuk arsip persuratan 10 tahun.
Validasi tipe (PDF/JPG/PNG) dan ukuran. Salinan di backup mengikuti masa retensi backup **[TERBUKA]**;
pemindaian malware **[TERBUKA]**.

`report_cards` unik per (`semester_id`, `student_id`, `period`). Mata pelajaran (`subjects`) adalah
master: guru hanya menulis `subject_kkm` dan `grade_entries`.

**Peringkat** bukan data sumber. **[FAKTA]** Dihitung dari total `grade_entries` per periode, per kelas
dan per tingkat (gabungan kelas paralel; tidak dicampur antar tingkat), lalu dibekukan di
`report_cards.snapshot` saat raport final. **[FAKTA]** Jika total sama, pemisahnya jumlah **alpa**
(status efektif dari `attendance_records`) dan aktivitas perpustakaan. **[ASUMSI]** Alpa dipakai lebih
dulu, lalu perpustakaan; modul perpustakaan baru ada di tahap 4, jadi sebelum itu hanya alpa. Rumus pemisah
sebaiknya satu fungsi terpisah (mudah diubah). Total nilai hanya sebanding jika himpunan mata pelajaran
sama dalam satu tingkat.

Komponen nilai pada `report_card_templates.config` dibuat generik dulu; kurikulum SD dan contoh raport
belum ada (lihat pertanyaan terbuka di `SPEC.md`).

## 8. Deployment

- **Dev**: Docker Compose di laptop. Boleh menjalankan Nest dan Nuxt langsung di host dengan
  PostgreSQL di Docker supaya hot reload lebih cepat. **[FAKTA]** tanpa server berbayar.
- **Produksi (Hostinger VPS)**: `compose.prod.yml` + Caddy untuk HTTPS. **[FAKTA]** Hostinger.
  Hanya port 80/443 dan SSH (kunci, bukan password) yang terbuka.
- **Konfigurasi**: `.env` per instalasi (tidak di repo) dan `infra/tenants/<sekolah>/`.
- **Sekolah baru**: `new-tenant.sh` membuat database, menjalankan migration, dan seed (admin
  pertama, peran, daftar aplikasi, konfigurasi sekolah).
- **Backup [ASUMSI]**: backup harian PostgreSQL dan volume arsip ke lokasi di luar server; backup
  bawaan VPS bukan satu-satunya. Restore diuji berkala. Kebijakan retensi **[TERBUKA]**.
- **Folder impor CSV**: **[FAKTA]** CSV boleh ditaruh di folder khusus yang dibaca web saat online, lalu
  file dipindah atau dihapus. **[ASUMSI]** `inbox/` ada di volume data di luar repo (tidak masuk git);
  web menampilkannya sebagai antrean "menunggu impor" dengan pratinjau dan validasi; admin menyetujui
  sebelum data disimpan; file sukses ke `processed/` (dihapus setelah masa simpan pendek), file gagal
  ke `failed/` dengan laporan error. Unggah lewat halaman admin tetap tersedia.
- **Rilis**: tag git per versi, image bertanda versi, `CHANGELOG.md`.
- **Migrasi ke server sekolah**: dump database, salin volume arsip, jalankan compose yang sama
  (lihat `MIGRATION-TO-CLIENT.md`).

## 9. Risiko

- Data pribadi anak dan nilai: akses ketat, audit, backup terenkripsi.
- Auth buatan sendiri: mitigasi dengan library teruji dan pengujian alur login/reset.
- Aturan penilaian raport berbeda per sekolah dan jenjang: skema nilai fleksibel tapi tidak berlebihan.
- Arsip 10 tahun: yang harus bertahan adalah file, format, dan backup, bukan hanya aplikasi.
- Versi antar sekolah menyimpang: disiplin rilis dan changelog.
- Impor CSV bisa menggandakan atau merusak data jika tidak divalidasi: validasi per baris, pratinjau, aman diulang.
- Surat sakit dapat memuat data kesehatan anak: akses dibatasi, file dihapus sesuai aturan, dan salinan di backup perlu diperhitungkan.
- Cakupan terlalu besar: fokus tahap 0-2 dulu.
