<script setup lang="ts">
const { tenant } = useTenant();
const { user, logout } = useAuth();
const route = useRoute();

const showHeader = computed(() => Boolean(user.value) && route.path !== '/login');
const accentColor = computed(() => tenant.value.primaryColor || '#1d4ed8');
const isAdminUser = computed(() => (user.value?.roles ?? []).includes('admin'));

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  kepala_sekolah: 'Kepala Sekolah',
  guru: 'Guru',
  wali_kelas: 'Wali Kelas',
  staff: 'Staff',
  pustakawan: 'Pustakawan',
  murid: 'Murid',
  wali_murid: 'Wali Murid',
};

const roleLabelText = computed(() => {
  const roles = user.value?.roles ?? [];
  if (roles.length === 0) {
    return user.value?.userType ?? '';
  }
  return roles.map((r) => ROLE_LABELS[r] ?? r).join(', ');
});

const userInitials = computed(() => {
  const name = user.value?.fullName?.trim() || 'U';
  const parts = name.split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('');
});
</script>

<template>
  <div class="min-h-screen bg-[#f8f8f5] text-slate-900">
    <div class="h-1 w-full" :style="{ backgroundColor: accentColor }" />

    <header
      v-if="showHeader"
      class="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md"
    >
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div class="flex items-center gap-3 sm:gap-5">
          <NuxtLink
            to="/"
            class="flex items-center gap-2.5 rounded-lg py-0.5 transition hover:opacity-85"
          >
            <img
              v-if="tenant.logoUrl"
              :src="tenant.logoUrl"
              :alt="tenant.name"
              class="h-8 w-8 rounded-lg object-contain shadow-xs"
            />
            <div>
              <div class="flex items-center gap-2">
                <span class="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  {{ tenant.name }}
                </span>
                <span
                  class="hidden rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide sm:inline-block"
                  style="background-color: var(--brand-tint); color: var(--brand-primary)"
                >
                  {{ tenant.levelCode }}
                </span>
              </div>
            </div>
          </NuxtLink>

          <nav
            v-if="!user?.mustChangePassword"
            aria-label="Navigasi utama"
            class="hidden items-center gap-1.5 sm:flex"
          >
            <NuxtLink
              to="/"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
              :class="
                route.path === '/'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              "
            >
              Portal Aplikasi
            </NuxtLink>
            <NuxtLink
              v-if="isAdminUser"
              to="/admin/users"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
              :class="
                route.path.startsWith('/admin')
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              "
            >
              Pengguna & Akses
            </NuxtLink>
          </nav>
        </div>

        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              class="hidden h-8 w-8 items-center justify-center rounded-full text-xs font-bold sm:inline-flex"
              style="background-color: var(--brand-tint); color: var(--brand-primary)"
            >
              {{ userInitials }}
            </span>
            <div class="text-right">
              <p class="text-sm font-semibold leading-tight text-slate-900">
                {{ user?.fullName }}
              </p>
              <p class="text-xs text-slate-500">
                <span class="font-mono">{{ user?.loginId }}</span> · {{ roleLabelText }}
              </p>
            </div>
          </div>

          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            @click="logout"
          >
            <svg
              aria-hidden="true"
              class="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      <slot />
    </main>
  </div>
</template>
