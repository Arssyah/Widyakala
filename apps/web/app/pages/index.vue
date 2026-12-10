<script setup lang="ts">
import type { PortalAppItem } from '~/types/auth';

useHead({ title: 'Portal Aplikasi' });

const { tenant } = useTenant();
const { user } = useAuth();

const APP_ROUTES: Record<string, { path: string; description: string; category: string }> = {
  'admin-users': {
    path: '/admin/users',
    category: 'Administrasi',
    description: 'Kelola akun pengguna, peran, reset password, dan izin aplikasi.',
  },
  academic: {
    path: '/academic',
    category: 'Akademik',
    description: 'Tahun ajaran, rombongan belajar, mata pelajaran, murid, guru, dan wali.',
  },
  attendance: {
    path: '/attendance',
    category: 'Kesiswaan',
    description: 'Absensi harian siswa serta unggah dan verifikasi surat sakit/izin.',
  },
  'report-card': {
    path: '/report-card',
    category: 'Penilaian',
    description: 'Pengaturan KKM, input nilai tengah/akhir semester, peringkat, dan cetak.',
  },
  inventory: {
    path: '/inventory',
    category: 'Sarana',
    description: 'Pendataan barang, stok ruangan, kebutuhan pengadaan, dan sewa ruang.',
  },
  library: {
    path: '/library',
    category: 'Literasi',
    description: 'Katalog buku lama/baru, peminjaman, dan catatan bacaan murid.',
  },
  correspondence: {
    path: '/correspondence',
    category: 'Tata Usaha',
    description: 'Template surat resmi sekolah dan arsip dokumen jangka panjang.',
  },
  'public-site': {
    path: '/public-site',
    category: 'Humas & Publik',
    description: 'Profil sekolah publik, pendaftaran PPDB online, dan info lowongan guru/staff.',
  },
};

const { data, pending, error, refresh } = await useFetch<{
  apps: PortalAppItem[];
  roles: string[];
}>('/api/v1/access/my-apps', {
  key: 'portal-my-apps',
});

// Modul administrasi sistem (`admin-users`) dipisahkan ke ruang kerja Panel Admin (/admin).
// Sesuai D-032, hanya tampilkan modul yang aktif dan memang diizinkan untuk peran pengguna ini.
const visibleApps = computed(() =>
  (data.value?.apps ?? []).filter(
    (app) => app.code !== 'admin-users' && app.isEnabled && app.isAllowed,
  ),
);

const greetingText = computed(() => {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
});

const READY_MODULE_ROUTES = new Set([
  'admin-users',
  'academic',
  'attendance',
  'report-card',
  'inventory',
  'library',
  'correspondence',
  'public-site',
]);

function appRoute(code: string): string | null {
  return READY_MODULE_ROUTES.has(code) ? APP_ROUTES[code]?.path ?? null : null;
}

function appDescription(code: string): string {
  return APP_ROUTES[code]?.description ?? 'Modul aplikasi sekolah.';
}

function appCategory(code: string): string {
  return APP_ROUTES[code]?.category ?? 'Modul';
}
</script>

<template>
  <div class="space-y-6">
    <section
      class="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
    >
      <div class="flex flex-wrap items-center justify-between gap-6">
        <div class="max-w-xl">
          <span
            class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style="background-color: var(--brand-tint); color: var(--brand-primary)"
          >
            Portal {{ tenant.name }} · Jenjang {{ tenant.levelCode }}
          </span>
          <h1 class="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {{ greetingText }}, {{ user?.fullName }}
          </h1>
          <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
            Hanya modul yang aktif dan diperuntukkan bagi peran Anda yang ditampilkan di sini.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-3 text-center">
            <p class="tabular-nums text-xl font-bold text-slate-900">{{ visibleApps.length }}</p>
            <p class="text-xs font-medium text-slate-600">Modul Tersedia</p>
          </div>
          <button
            type="button"
            class="ui-btn ui-btn-secondary ui-btn-sm"
            @click="() => refresh()"
          >
            <svg
              aria-hidden="true"
              class="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>
    </section>

    <div v-if="pending" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <div
        v-for="n in 6"
        :key="n"
        class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
      />
    </div>

    <div
      v-else-if="error"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      Gagal memuat daftar aplikasi. Silakan muat ulang halaman.
    </div>

    <div
      v-else-if="visibleApps.length === 0"
      class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"
    >
      <p class="text-sm font-semibold text-slate-800">
        Belum ada modul yang dibuka untuk akun Anda.
      </p>
      <p class="mt-1 text-xs text-slate-500">
        Hubungi admin sekolah apabila Anda memerlukan akses ke modul tertentu.
      </p>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article
        v-for="app in visibleApps"
        :key="app.id"
        class="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-6"
      >
        <div>
          <div class="flex items-start justify-between gap-3">
            <AppModuleIcon :code="app.code" />

            <span
              class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
            >
              <svg
                aria-hidden="true"
                class="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <span>Tersedia</span>
            </span>
          </div>

          <p class="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {{ appCategory(app.code) }}
          </p>
          <h2 class="mt-0.5 text-base font-bold text-slate-900">{{ app.name }}</h2>
          <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
            {{ appDescription(app.code) }}
          </p>
        </div>

        <div class="mt-5 border-t border-slate-100 pt-4">
          <NuxtLink
            v-if="appRoute(app.code)"
            :to="appRoute(app.code)!"
            class="ui-btn ui-btn-primary ui-btn-sm"
          >
            <span>Buka Aplikasi</span>
            <svg
              aria-hidden="true"
              class="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
            >
              <path d="M5 12h14M13 5l7 7-7 7" />
            </svg>
          </NuxtLink>

          <span
            v-else
            class="inline-block text-xs font-medium text-slate-500"
          >
            Halaman modul akan hadir pada tahap berikutnya
          </span>
        </div>
      </article>
    </div>
  </div>
</template>
