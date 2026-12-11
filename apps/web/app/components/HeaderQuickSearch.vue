<script setup lang="ts">
interface SearchMenuItem {
  id: string;
  label: string;
  group: string;
  to: string;
  keywords: string;
  roles?: string[];
}

const ALL_MENU_ITEMS: SearchMenuItem[] = [
  {
    id: 'portal',
    label: 'Portal Aplikasi',
    group: 'Beranda',
    to: '/',
    keywords: 'beranda home dashboard modul portal',
  },
  {
    id: 'academic-years',
    label: 'Tahun Ajaran & Semester',
    group: 'Data Induk',
    to: '/academic?tab=years',
    keywords: 'tahun ajaran semester ganjil genap periode aktif akademik',
    roles: ['admin'],
  },
  {
    id: 'academic-subjects',
    label: 'Mata Pelajaran Master',
    group: 'Data Induk',
    to: '/academic?tab=subjects',
    keywords: 'mapel mata pelajaran kurikulum akademik',
    roles: ['admin'],
  },
  {
    id: 'academic-classes',
    label: 'Kelas / Rombel',
    group: 'Data Induk',
    to: '/academic?tab=classes',
    keywords: 'kelas rombel wali kelas anggota kelas mapel guru',
    roles: ['admin'],
  },
  {
    id: 'academic-students',
    label: 'Data Murid',
    group: 'Data Induk',
    to: '/academic?tab=students',
    keywords: 'murid siswa nis peserta didik',
    roles: ['admin'],
  },
  {
    id: 'academic-teachers',
    label: 'Data Guru',
    group: 'Data Induk',
    to: '/academic?tab=teachers',
    keywords: 'guru pengajar nip nuptk',
    roles: ['admin'],
  },
  {
    id: 'academic-guardians',
    label: 'Wali Murid & Kartu Akun',
    group: 'Data Induk',
    to: '/academic?tab=guardians',
    keywords: 'wali murid orang tua kartu akun cetak w-',
    roles: ['admin'],
  },
  {
    id: 'academic-imports',
    label: 'Impor CSV Data Induk',
    group: 'Data Induk',
    to: '/academic?tab=imports',
    keywords: 'impor csv excel massal template unggah',
    roles: ['admin'],
  },
  {
    id: 'attendance-daily',
    label: 'Input Absensi Harian',
    group: 'Absensi',
    to: '/attendance?tab=daily',
    keywords: 'absensi kehadiran harian hadir sakit izin alpa',
    roles: ['admin', 'guru', 'wali_kelas', 'kepala_sekolah'],
  },
  {
    id: 'attendance-excuses',
    label: 'Surat Sakit / Izin',
    group: 'Absensi',
    to: '/attendance?tab=excuses',
    keywords: 'surat sakit izin verifikasi lampiran unggah',
  },
  {
    id: 'attendance-summary',
    label: 'Rekap Absensi Kelas',
    group: 'Absensi',
    to: '/attendance?tab=summary',
    keywords: 'rekap absensi laporan alpa kelas',
    roles: ['admin', 'guru', 'wali_kelas', 'kepala_sekolah'],
  },
  {
    id: 'rc-kkm',
    label: 'KKM & Kunci Periode Nilai',
    group: 'Raport',
    to: '/report-card?tab=kkm',
    keywords: 'kkm raport periode kunci nilai',
    roles: ['admin', 'guru', 'wali_kelas', 'kepala_sekolah'],
  },
  {
    id: 'rc-grades',
    label: 'Input Nilai Mata Pelajaran',
    group: 'Raport',
    to: '/report-card?tab=grades',
    keywords: 'nilai input nilai tengah semester akhir semester raport',
    roles: ['admin', 'guru', 'wali_kelas', 'kepala_sekolah'],
  },
  {
    id: 'rc-reports',
    label: 'Peringkat & Cetak Raport',
    group: 'Raport',
    to: '/report-card?tab=reports',
    keywords: 'peringkat ranking cetak raport snapshot catatan wali',
    roles: ['admin', 'guru', 'wali_kelas', 'kepala_sekolah'],
  },
  {
    id: 'inv-items',
    label: 'Stok Barang Inventaris',
    group: 'Inventaris',
    to: '/inventory?tab=items',
    keywords: 'inventaris barang stok sarana prasarana',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'inv-rooms',
    label: 'Daftar Ruangan Sekolah',
    group: 'Inventaris',
    to: '/inventory?tab=rooms',
    keywords: 'ruangan aula lab kapasitas inventaris',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'inv-procurements',
    label: 'Pengajuan Kebutuhan Barang Baru',
    group: 'Inventaris',
    to: '/inventory?tab=procurements',
    keywords: 'pengadaan kebutuhan barang baru beli usulan',
    roles: ['admin', 'staff', 'guru', 'wali_kelas', 'kepala_sekolah'],
  },
  {
    id: 'inv-rentals',
    label: 'Sewa Ruangan Event',
    group: 'Inventaris',
    to: '/inventory?tab=rentals',
    keywords: 'sewa ruangan event jadwal booking aula',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'lib-books',
    label: 'Katalog Buku Perpustakaan',
    group: 'Perpustakaan',
    to: '/library?tab=books',
    keywords: 'perpustakaan buku katalog lama baru literasi',
    roles: ['admin', 'pustakawan', 'staff', 'guru', 'wali_kelas'],
  },
  {
    id: 'lib-loans',
    label: 'Peminjaman Buku',
    group: 'Perpustakaan',
    to: '/library?tab=loans',
    keywords: 'pinjam buku pengembalian peminjaman perpustakaan',
    roles: ['admin', 'pustakawan', 'staff'],
  },
  {
    id: 'lib-reading',
    label: 'Catatan Bacaan Murid',
    group: 'Perpustakaan',
    to: '/library?tab=reading',
    keywords: 'bacaan murid literasi catatan baca perpustakaan',
    roles: ['admin', 'pustakawan', 'guru', 'wali_kelas', 'staff'],
  },
  {
    id: 'corr-letters',
    label: 'Surat Resmi & Persetujuan',
    group: 'Persuratan',
    to: '/correspondence?tab=letters',
    keywords: 'surat keluar masuk persetujuan kepala sekolah cetak tata usaha',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'corr-templates',
    label: 'Template Surat Resmi',
    group: 'Persuratan',
    to: '/correspondence?tab=templates',
    keywords: 'template surat keterangan undangan format persuratan',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'corr-archives',
    label: 'Arsip Dokumen 10 Tahun',
    group: 'Persuratan',
    to: '/correspondence?tab=archives',
    keywords: 'arsip dokumen pdf retensi 10 tahun checksum persuratan',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'ps-ppdb',
    label: 'Kelola Pendaftar PPDB',
    group: 'Publik & PPDB',
    to: '/public-site?tab=ppdb',
    keywords: 'ppdb pendaftaran murid baru verifikasi publik',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'ps-profile',
    label: 'Profil Sekolah & Visi Misi',
    group: 'Publik & PPDB',
    to: '/public-site?tab=profile',
    keywords: 'profil sekolah visi misi kontak halaman publik',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'ps-jobs',
    label: 'Info Lowongan Guru & Staff',
    group: 'Publik & PPDB',
    to: '/public-site?tab=jobs',
    keywords: 'loker lowongan kerja guru staff rekrutmen',
    roles: ['admin', 'staff', 'kepala_sekolah'],
  },
  {
    id: 'approval-deletions',
    label: 'Persetujuan Hapus Akun',
    group: 'Persetujuan',
    to: '/approvals/deletions',
    keywords: 'persetujuan hapus akun kepala sekolah audit',
    roles: ['kepala_sekolah', 'admin'],
  },
  {
    id: 'admin-overview',
    label: 'Ringkasan Panel Admin',
    group: 'Panel Admin',
    to: '/admin',
    keywords: 'admin panel dashboard ringkasan administrasi sistem',
    roles: ['admin'],
  },
  {
    id: 'admin-users',
    label: 'Daftar Pengguna',
    group: 'Panel Admin',
    to: '/admin/users?tab=users',
    keywords: 'pengguna user akun reset password tambah hapus user',
    roles: ['admin'],
  },
  {
    id: 'admin-roles',
    label: 'Matriks Akses Peran',
    group: 'Panel Admin',
    to: '/admin/users?tab=roles',
    keywords: 'peran role izin akses hak aplikasi',
    roles: ['admin'],
  },
  {
    id: 'admin-school',
    label: 'Identitas Sekolah (Nama & Logo)',
    group: 'Panel Admin',
    to: '/admin/users?tab=school',
    keywords: 'identitas sekolah nama sekolah logo ubah branding',
    roles: ['admin'],
  },
];

const { user } = useAuth();
const router = useRouter();
const wrapperRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const query = ref('');
const open = ref(false);
const activeIndex = ref(0);

const allowedItems = computed(() => {
  const userRoles = user.value?.roles ?? [];
  return ALL_MENU_ITEMS.filter((item) => {
    if (!item.roles || item.roles.length === 0) return true;
    return item.roles.some((r) => userRoles.includes(r));
  });
});

const results = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return allowedItems.value.slice(0, 8);
  return allowedItems.value
    .filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.includes(q),
    )
    .slice(0, 10);
});

watch(results, () => {
  activeIndex.value = 0;
});

async function selectItem(item: SearchMenuItem): Promise<void> {
  open.value = false;
  query.value = '';
  inputRef.value?.blur();
  await router.push(item.to);
}

function handleKeydown(event: KeyboardEvent): void {
  if (!open.value && (event.key === 'ArrowDown' || event.key === 'Enter')) {
    open.value = true;
    return;
  }
  if (event.key === 'Escape') {
    open.value = false;
    inputRef.value?.blur();
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (results.value.length > 0) {
      activeIndex.value = (activeIndex.value + 1) % results.value.length;
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (results.value.length > 0) {
      activeIndex.value =
        (activeIndex.value - 1 + results.value.length) % results.value.length;
    }
  } else if (event.key === 'Enter') {
    const target = results.value[activeIndex.value];
    if (target) {
      event.preventDefault();
      void selectItem(target);
    }
  }
}

function onGlobalKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    inputRef.value?.focus();
    open.value = true;
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (wrapperRef.value && !wrapperRef.value.contains(event.target as Node)) {
    open.value = false;
  }
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeydown);
  document.addEventListener('pointerdown', onDocumentPointerDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown);
  document.removeEventListener('pointerdown', onDocumentPointerDown);
});
</script>

<template>
  <search ref="wrapperRef" class="relative min-w-0 flex-1 max-w-xs md:max-w-sm lg:max-w-md">
    <label for="header-quick-search" class="visually-hidden">
      Cari menu atau submenu aplikasi
    </label>
    <div class="relative flex items-center">
      <svg
        aria-hidden="true"
        class="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        id="header-quick-search"
        ref="inputRef"
        v-model="query"
        type="search"
        autocomplete="off"
        placeholder="Cari menu atau submenu..."
        class="ui-input min-h-9 pr-3 pl-9 text-xs lg:pr-14"
        @focus="open = true"
        @keydown="handleKeydown"
      />
      <kbd
        aria-hidden="true"
        class="ui-kbd-hint pointer-events-none absolute right-2.5 hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 lg:inline-block"
      >
        Ctrl K
      </kbd>
    </div>

    <div
      v-if="open"
      class="absolute left-0 right-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
    >
      <template v-if="results.length > 0">
        <button
          v-for="(item, idx) in results"
          :key="item.id"
          type="button"
          class="flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition"
          :class="
            idx === activeIndex
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          "
          @mouseenter="activeIndex = idx"
          @click="selectItem(item)"
        >
          <span class="font-semibold">{{ item.label }}</span>
          <span
            class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            :class="
              idx === activeIndex
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-500'
            "
          >
            {{ item.group }}
          </span>
        </button>
      </template>
      <p v-else class="px-3 py-4 text-center text-xs text-slate-500">
        Menu "{{ query }}" tidak ditemukan.
      </p>
    </div>
  </search>
</template>
