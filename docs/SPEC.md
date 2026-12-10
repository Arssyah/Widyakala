# SPEC: Aplikasi Sekolah Terpadu

> Dokumen ini selalu mencerminkan kondisi **terkini**. Jika konsep berubah, tulis ulang bagian terkait
> (jangan menumpuk catatan). Riwayat keputusan ada di `DECISIONS.md`.
> Terakhir diperbarui: 2026-11-10

Legenda: **[FAKTA]** = dinyatakan pemilik proyek. **[ASUMSI]** = usulan/asumsi yang belum dikonfirmasi.
**[TERBUKA]** = pertanyaan yang belum dijawab.

## 1. Ringkasan

Aplikasi sekolah dengan satu login dan banyak modul (raport, absensi, inventaris, perpustakaan,
persuratan, profil sekolah/PPDB). Tujuannya memudahkan guru, murid, staff, dan wali murid dalam
bertransaksi serta menerima informasi sekolah. **[FAKTA]**

Aplikasi akan **dijual ke beberapa sekolah** (target awal 2-3 sekolah). Sekolah pertama adalah
jenjang **SD**. **[FAKTA]**

## 2. Model bisnis dan deployment

- **[FAKTA]** Penjualan berupa langganan; garansi 1 tahun dengan maksimal **2 kali** tambahan
  fitur/revisi aplikasi.
- **[FAKTA]** 1 sekolah = 1 database. Pengaturan antar sekolah dibuat minimal (konfigurasi, bukan kode).
- **[FAKTA]** Awalnya di-hosting sendiri (Hostinger); kemudian sekolah bermigrasi ke server mereka
  dengan bantuan pendaftaran hosting dari pengembang.
- **[FAKTA]** Development di laptop (Docker Compose). Server baru dipakai saat ada pembeli/demo.
- **[ASUMSI]** Tiap revisi garansi dicatat di `CHANGELOG.md` dengan label "Revisi garansi #1/#2"
  agar batas jatah jelas.

## 3. Pengguna dan peran

| Peran | Kegunaan | Status |
|---|---|---|
| Guru | Input nilai, jadwal, dan informasi kelas | [FAKTA] |
| Murid | Lihat informasi perpustakaan dan raport | [FAKTA] |
| Wali murid | Lihat informasi perpustakaan dan raport anaknya | [FAKTA] |
| Staff | Kelola stok inventaris, barang/ruangan baru, peminjaman | [FAKTA] |
| Admin sistem | Kelola pengguna, peran, akses aplikasi, reset password | [FAKTA] |
| Petugas perpustakaan | Data buku dan peminjaman | [FAKTA] |
| Kepala sekolah | Melihat laporan, persetujuan surat | [FAKTA] |

## 4. Autentikasi dan hak akses

- **[FAKTA]** Auth dibuat sendiri (tanpa Keycloak). Satu login dengan dua ruang kerja terpisah: **Panel Admin (`/admin/**`)** untuk administrasi sistem (pengguna, peran, akses, identitas sekolah) dan **Portal Pengguna (`/`)** yang menampilkan modul operasional sekolah (hanya yang diizinkan yang bisa dibuka).
- **[FAKTA]** Login: murid memakai **NIS**; guru memakai **nomor induk**; wali murid memakai
  **nomor induk yang digenerate** saat wali didaftarkan, dengan **password awal acak**.
- **[FAKTA]** Wajib ganti password pada login pertama. Reset password oleh admin/tata usaha
  (tanpa email). Satu akun wali bisa terhubung ke beberapa anak.
- **[FAKTA]** Akses per aplikasi ditentukan oleh peran, dengan pengecualian per pengguna.
  Izin yang lebih rinci di dalam aplikasi (misalnya "boleh edit nilai") ditambahkan setelah tahap 2.
- Pengecekan hak akses **selalu di backend**; tampilan tombol nonaktif di portal hanya kenyamanan UI.

## 5. Modul dan tahapan

| Tahap | Isi | Status |
|---|---|---|
| 0 | Setup repo, Docker, auth, pengguna, peran, akses aplikasi, portal, konfigurasi per sekolah, skrip deploy dan backup | Direncanakan |
| 1 | Data induk: murid, guru, wali, kelas, tahun ajaran, mata pelajaran | Direncanakan |
| 2 | Absensi siswa dan Raport (SD dulu) | Direncanakan |
| 3 | Inventaris dan sewa ruangan | Direncanakan |
| 4 | Perpustakaan | Direncanakan |
| 5 | Persuratan dan pengarsipan | Direncanakan |
| 6 | School profile, PPDB, info loker | Direncanakan |

**[ASUMSI]** MVP sungguhan adalah tahap 0 sampai 2. Urutan tahap 3-6 dapat berubah mengikuti
kebutuhan sekolah pertama (misalnya halaman publik dimajukan).

### 5.1 Tahap 0: Fondasi
- Login, ganti password, logout, sesi aman.
- Portal aplikasi (daftar semua aplikasi, hanya yang diizinkan yang aktif).
- Manajemen pengguna oleh admin (buat, nonaktifkan, reset password, hapus akun). **[FAKTA]** Selama tahap pengembangan, admin dapat menghapus permanen semua tipe akun beserta data terkait (tercatat di log audit); saat produksi berjalan, penghapusan akun memerlukan riwayat log data terkait dan **persetujuan Kepala Sekolah**.
- Konfigurasi per sekolah (nama, logo, warna, modul aktif, format raport) dari file/seed.
- `new-tenant.sh`: buat sekolah baru (database, migration, seed admin pertama).
- Backup dan restore database serta folder arsip.

### 5.2 Tahap 1: Data induk
- Tahun ajaran dan semester, kelas (rombongan belajar) beserta wali kelas, mata pelajaran.
- Data murid, guru, wali murid; relasi wali-murid; penempatan murid ke kelas.
- **[FAKTA]** Input manual per orang dan input massal via CSV (lihat 5.5).
- Pembuatan akun wali: nomor induk generate + password awal acak, bisa dicetak sebagai kartu.

### 5.3 Tahap 2: Absensi dan Raport
- **Absensi [FAKTA]**: dicatat per hari (bukan per mata pelajaran). **[ASUMSI]** Per kelas, status
  hadir/sakit/izin/alpa, direkap per semester; dapat dilihat wali murid.
- **Absensi [FAKTA]**: sakit dan izin berbeda dari alpa, tetapi agar **sah** harus disertai **surat**.
  Jika surat tidak diberikan dalam batas **3 hari**, ketidakhadiran itu dianggap **alpa**.
- **Absensi [ASUMSI]**: sakit/izin berstatus "menunggu surat" sampai surat diunggah atau batas 3 hari
  lewat. Batas dihitung 3 hari kalender sejak tanggal ketidakhadiran. Status yang dilaporkan tetap
  disimpan; status efektif (dihitung alpa atau tidak) diturunkan dari status surat dan batas waktu,
  sehingga riwayat tidak hilang. Wali kelas dapat mengoreksi dengan alasan, tercatat di log audit.
  Wali murid melihat status surat beserta batas waktunya.
- **Absensi [FAKTA]**: surat sakit/izin dikirim sebagai **soft file** (diunggah wali murid lewat
  aplikasi). Surat seorang murid dihapus otomatis **setelah murid tersebut naik kelas/tingkat**, bukan
  tiap semester. Selama tahun ajaran berjalan, surat tetap bisa dibuka oleh yang berhak.
- **Absensi [ASUMSI]**: surat yang diunggah dalam batas 3 hari menghentikan hitungan alpa sementara,
  lalu wali kelas memverifikasi (sah atau ditolak); ditolak dianggap alpa. Format PDF/JPG/PNG dengan
  batas ukuran (mis. 5 MB, dapat diubah). File hanya bisa dilihat wali murid yang mengunggah, wali
  kelas, dan admin, karena surat dokter bisa memuat data kesehatan anak.
- **Absensi [ASUMSI]**: yang dihapus hanya **file**. Catatan (surat diunggah, hasil verifikasi, siapa
  dan kapan) tetap ada agar status alpa dan log audit tetap sah. Surat sakit/izin **tidak** masuk
  arsip persuratan 10 tahun (berbeda dari surat resmi sekolah). Penghapusan dipicu aksi admin "proses
  kenaikan kelas" (bukan jam) dan hanya untuk murid yang diproses naik kelas, supaya tidak terhapus
  sebelum raport akhir semester final.
- **Absensi [ASUMSI]**: "naik jenjang" diartikan naik kelas/tingkat (mis. kelas 1 ke kelas 2), sesuai
  arti "jenjang" pada peringkat. Murid yang tidak naik kelas: file tetap disimpan sampai ia naik kelas.
- **[TERBUKA]** Pemindaian malware pada file unggahan.
- **Raport [FAKTA]**: dibuat digital, bisa dicetak untuk dibagikan.
- **Raport [FAKTA]**: mata pelajaran adalah **data master**; guru hanya mengisi nilai (dan KKM)
  pada mata pelajaran yang sudah ada, bukan membuat atau mengubah mata pelajaran.
- **Raport [FAKTA]**: ada **dua jenis** raport, yaitu **tengah semester** dan **akhir semester**.
- **Raport [FAKTA]**: **KKM** per mata pelajaran diinput guru terlebih dahulu sebelum nilai.
- **Peringkat [FAKTA]**: dasarnya **total nilai**. Cakupan: per kelas (mis. 1A, 1B, 1C) dan per tingkat,
  yaitu gabungan kelas paralel dalam satu tingkat (semua kelas 1, semua kelas 2, dst.). Peringkat
  **tidak dicampur antar tingkat**. Yang dimaksud "antar jenjang" adalah antar kelas dalam satu tingkat.
- **Peringkat [FAKTA]**: jika total nilai sama, urutan ditentukan oleh **absensi** dan **aktivitas
  perpustakaan**.
- **Raport [ASUMSI]** Alur per semester: admin mengelola mata pelajaran master -> guru mengatur KKM ->
  guru menginput nilai periode tengah semester -> wali kelas melengkapi catatan dan memfinalkan raport
  tengah semester -> hal yang sama untuk akhir semester. Admin dapat membuka/menutup periode input nilai.
- **Raport [ASUMSI]** Raport yang sudah final disimpan sebagai snapshot (nilai, KKM, peringkat) agar
  tidak berubah jika data induk berubah. Format cetak berupa konfigurasi template per jenjang; karena
  belum ada contoh raport, komponen awal dibuat generik (nilai angka per mata pelajaran per periode,
  catatan wali kelas, rekap absensi) dan disesuaikan nanti.
- **Peringkat [FAKTA]**: dari absensi, yang dihitung hanya **alpa** (semakin sedikit alpa semakin
  baik). Sakit dan izin yang sah tidak dihitung.
- **Peringkat [ASUMSI]**: pemisah dipakai berurutan: alpa lebih dulu, lalu aktivitas perpustakaan
  (mis. jumlah buku yang dipinjam/dibaca pada semester itu); jika masih sama, peringkatnya sama.
  Pemisah perpustakaan baru berlaku setelah modul perpustakaan (tahap 4) ada; sebelum itu hanya alpa.
- **Peringkat [ASUMSI]**: peringkat tengah semester dihitung dari total nilai tengah semester, dan
  peringkat akhir semester dari total nilai akhir semester. Total nilai hanya sebanding jika semua murid
  dalam satu tingkat memiliki himpunan mata pelajaran yang sama.
- **Peringkat [ASUMSI]**: tampil atau tidaknya di raport cetak dapat diatur per sekolah. Murid/wali
  hanya melihat peringkat anaknya sendiri, bukan daftar peringkat murid lain.
- **[TERBUKA]** Kurikulum SD yang dipakai (istilah dan komponen seperti KKM berbeda antar kurikulum).
  Pemilik proyek belum memiliki contoh raport.

### 5.4 Tahap 3-6 (ringkas)
- **Inventaris [FAKTA]**: informasi barang dan ruangan, jumlah stok, kebutuhan barang baru,
  penyewaan ruangan untuk event.
- **Perpustakaan [FAKTA]**: pendataan buku lama/baru, peminjaman, pendataan bacaan murid.
- **Persuratan [FAKTA]**: template surat dan pengarsipan yang bertahan sekitar 10 tahun.
  **[ASUMSI]** Template HTML manual lebih dulu; OCR belakangan hanya untuk pencarian arsip scan.
  Arsip disimpan sebagai PDF/A di penyimpanan terpisah dari database dengan backup di luar server.
- **School profile/PPDB/loker [FAKTA]**: halaman utama sekolah, pendaftaran murid baru, info lowongan
  guru/staff.

### 5.5 Input massal via CSV

- **[FAKTA]** Input massal via CSV dibutuhkan, terutama sebagai cadangan: saat sistem tidak bisa dipakai,
  data dicatat manual di spreadsheet, lalu diunggah ke sistem setelah pulih.
- **[FAKTA]** File CSV dapat ditaruh di folder khusus yang dibaca web saat sistem online, lalu file
  dipindahkan keluar atau dihapus setelah diproses.
- **[ASUMSI]** Folder `inbox` berada di volume data di luar repo (tidak masuk git). File di sana muncul
  di halaman admin sebagai "menunggu impor" dengan pratinjau dan validasi; admin menyetujui sebelum data
  disimpan. File yang berhasil dipindah ke `processed/` (dihapus setelah masa simpan pendek), yang gagal
  ke `failed/` beserta laporan error. Unggah langsung lewat halaman admin tetap tersedia.
- **[ASUMSI]** Cakupan: murid, guru, wali (tahap 1) dan absensi (tahap 2). Template CSV disediakan,
  validasi per baris, pratinjau sebelum disimpan, laporan baris yang gagal, aman diulang (tidak
  menggandakan data), dan setiap impor dicatat di log audit.

## 6. Di luar lingkup **[FAKTA]** (daftar usulan disetujui pemilik proyek)

- Pembayaran SPP dan keuangan.
- Chat/forum.
- Aplikasi mobile native (cukup web responsif/PWA).
- Integrasi Dapodik. **[FAKTA]** Tidak diperlukan.
- Absensi dan penggajian guru/staff.
- Impor data lama. **[FAKTA]** Tidak ada data awal.

## 7. Kebutuhan non-fungsional

- **Keamanan [ASUMSI]**: data murid adalah data pribadi anak. Kontrol akses ketat, log audit untuk
  login/perubahan nilai/perubahan hak akses, backup terenkripsi. Periksa kewajiban hukum yang berlaku
  di Indonesia (mis. UU Pelindungan Data Pribadi) dengan pihak yang kompeten.
- **Keterbacaan kode [FAKTA]**: modular, file kecil, nama jelas, komentar menjelaskan "kenapa".
- **Perubahan skema DB [FAKTA]**: wajib lewat migration dan catatan keputusan.
- **Skala [FAKTA]**: sekitar 300 murid atau lebih per sekolah, ditambah guru, staff, dan wali.
  **[ASUMSI]** Skala ini kecil untuk PostgreSQL di satu VPS; uji beban pada hari pembagian raport.
  **[TERBUKA]** Kebutuhan offline di luar cadangan CSV belum dijawab.

## 8. Pertanyaan terbuka

1. Kurikulum SD yang dipakai (format raport awal disepakati generik dulu dan disesuaikan nanti setelah ada contoh raport resmi).
2. Ukuran aktivitas perpustakaan sebagai pemisah peringkat tahap 4 (cara hitung batas surat sakit/izin sudah ditetapkan **[FAKTA]**: 3 hari sekolah Senin–Jumat, inklusif hari pertama sakit/izin).
