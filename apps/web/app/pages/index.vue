<script setup lang="ts">
import type { PortalAppItem } from '~/types/auth';

useHead({ title: 'Portal Aplikasi' });

const { tenant } = useTenant();
const { user } = useAuth();

const filterMode = ref<'all' | 'allowed'>('all');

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
};

const { data, pending, error, refresh } = await useFetch<{
  apps: PortalAppItem[];
  roles: string[];
}>('/api/v1/access/my-apps', {
  key: 'portal-my-apps',
});

// Modul administrasi sistem (`admin-users`) dipisahkan ke ruang kerja Panel Admin (/admin).
const allApps = computed(() =>
  (data.value?.apps ?? []).filter((app) => app.code !== 'admin-users'),
);
const allowedCount = computed(() => allApps.value.filter((a) => a.isAllowed).length);
const filteredApps = computed(() =>
  filterMode.value === 'allowed'
    ? allApps.value.filter((a) => a.isAllowed)
    : allApps.value,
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

function statusBadge(app: PortalAppItem): {
  label: string;
  className: string;
  kind: 'ready' | 'disabled' | 'denied';
} {
  if (!app.isEnabled) {
    return {
      label: 'Belum aktif',
      className: 'bg-slate-100 text-slate-600 border-slate-200',
      kind: 'disabled',
    };
  }
  if (!app.isAllowed) {
    return {
      label: 'Tidak diizinkan',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
      kind: 'denied',
    };
  }
  return {
    label: 'Bisa dibuka',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    kind: 'ready',
  };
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
            Semua modul sekolah tampil di sini. Hanya modul yang aktif untuk sekolah dan diizinkan untuk peran Anda yang dapat dibuka.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-center">
            <p class="text-xl font-bold text-slate-900">{{ allowedCount }}</p>
            <p class="text-xs font-medium text-slate-600">Siap Dibuka</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-center">
            <p class="text-xl font-bold text-slate-900">{{ allApps.length }}</p>
            <p class="text-xs font-medium text-slate-600">Total Modul</p>
          </div>
        </div>
      </div>
    </section>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
        <button
          type="button"
          :aria-pressed="filterMode === 'all'"
          class="min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition"
          :class="
            filterMode === 'all'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900'
          "
          @click="filterMode = 'all'"
        >
          Semua Modul ({{ allApps.length }})
        </button>
        <button
          type="button"
          :aria-pressed="filterMode === 'allowed'"
          class="min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition"
          :class="
            filterMode === 'allowed'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:text-slate-900'
          "
          @click="filterMode = 'allowed'"
        >
          Bisa Dibuka ({{ allowedCount }})
        </button>
      </div>

      <button
        type="button"
        class="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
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

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article
        v-for="app in filteredApps"
        :key="app.id"
        class="group flex flex-col justify-between rounded-2xl border p-5 transition sm:p-6"
        :class="
          app.isAllowed
            ? 'border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md'
            : 'border-slate-200/80 bg-white/60 opacity-80'
        "
      >
        <div>
          <div class="flex items-start justify-between gap-3">
            <AppModuleIcon :code="app.code" />

            <span
              class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              :class="statusBadge(app).className"
            >
              <svg
                v-if="statusBadge(app).kind === 'ready'"
                aria-hidden="true"
                class="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <svg
                v-else
                aria-hidden="true"
                class="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect width="18" height="11" x="3" y="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{{ statusBadge(app).label }}</span>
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
            v-if="app.isAllowed && appRoute(app.code)"
            :to="appRoute(app.code)!"
            class="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            :style="{ backgroundColor: tenant.primaryColor }"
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
            v-else-if="app.isAllowed"
            class="inline-block text-xs font-medium text-slate-500"
          >
            Halaman modul akan hadir pada tahap berikutnya
          </span>
          <span v-else class="inline-block text-xs text-slate-500">
            {{
              app.isEnabled
                ? 'Khusus peran yang diberi izin'
                : 'Belum diaktifkan pada konfigurasi sekolah'
            }}
          </span>
        </div>
      </article>
    </div>
  </div>
</template>
