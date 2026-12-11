<script setup lang="ts">
const { tenant } = useTenant();
const { user, logout } = useAuth();
const route = useRoute();

const accentColor = computed(() => tenant.value.primaryColor || '#1d4ed8');
const profilePopoverRef = ref<HTMLElement | null>(null);
const mobileNavOpen = ref(false);
const desktopSidebarOpen = ref(true);
const showPasswordDialog = ref(false);
const showLogoutDialog = ref(false);

const remainingPasswordChanges = computed(() => {
  const max = user.value?.maxPasswordChanges ?? 3;
  const used = user.value?.passwordChangeCount ?? 0;
  return Math.max(0, max - used);
});

watch(
  () => route.fullPath,
  () => {
    mobileNavOpen.value = false;
  },
);

function closeProfilePopover(): void {
  const el = profilePopoverRef.value as (HTMLElement & { hidePopover?: () => void }) | null;
  el?.hidePopover?.();
}

function openPasswordDialog(): void {
  closeProfilePopover();
  showPasswordDialog.value = true;
}

function handleLogout(): void {
  closeProfilePopover();
  showLogoutDialog.value = true;
}

async function confirmLogout(): Promise<void> {
  showLogoutDialog.value = false;
  await logout();
}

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
  const name = user.value?.fullName?.trim() || 'A';
  const parts = name.split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('');
});

function isNavActive(targetPath: string, targetTab?: string): boolean {
  if (route.path !== targetPath) {
    return false;
  }
  if (!targetTab) {
    return true;
  }
  const currentTab = typeof route.query.tab === 'string' ? route.query.tab : 'users';
  return currentTab === targetTab;
}
</script>

<template>
  <div class="min-h-screen bg-[#f8f8f5] text-slate-900">
    <div class="h-1 w-full" :style="{ backgroundColor: accentColor }" />

    <div class="flex min-h-[calc(100vh-4px)]">
      <!-- Backdrop mobile -->
      <div
        v-if="mobileNavOpen"
        aria-hidden="true"
        class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
        @click="mobileNavOpen = false"
      />

      <!-- Sidebar Panel Admin -->
      <aside
        aria-label="Navigasi Panel Admin"
        class="fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200/90 bg-white transition-all duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-[calc(100vh-4px)]"
        :class="[
          mobileNavOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
          desktopSidebarOpen
            ? 'lg:w-64 lg:translate-x-0'
            : 'lg:pointer-events-none lg:w-0 lg:overflow-hidden lg:border-r-0 lg:opacity-0',
        ]"
      >
        <div class="flex items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-4">
          <NuxtLink to="/admin" class="flex min-w-0 items-center gap-2.5">
            <img
              v-if="tenant.logoUrl"
              :src="tenant.logoUrl"
              :alt="tenant.name"
              class="h-8 w-8 shrink-0 rounded-lg object-contain shadow-xs"
            />
            <div class="min-w-0">
              <p class="truncate text-sm font-bold tracking-tight text-slate-900">
                {{ tenant.name }}
              </p>
              <span
                class="mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style="background-color: var(--brand-tint); color: var(--brand-primary)"
              >
                Panel Admin
              </span>
            </div>
          </NuxtLink>

          <button
            type="button"
            aria-label="Tutup menu"
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            @click="mobileNavOpen = false"
          >
            <svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" x2="6" y1="6" y2="18" />
              <line x1="6" x2="18" y1="6" y2="18" />
            </svg>
          </button>
        </div>

        <nav class="flex-1 space-y-5 overflow-y-auto px-3 py-4 text-sm">
          <div>
            <p class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Utama
            </p>
            <div class="mt-1.5 space-y-1">
              <NuxtLink
                to="/admin"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition"
                :class="
                  isNavActive('/admin')
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                "
              >
                <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="7" height="9" x="3" y="3" rx="1" />
                  <rect width="7" height="5" x="14" y="3" rx="1" />
                  <rect width="7" height="9" x="14" y="12" rx="1" />
                  <rect width="7" height="5" x="3" y="16" rx="1" />
                </svg>
                <span>Ringkasan</span>
              </NuxtLink>
            </div>
          </div>

          <div>
            <p class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Administrasi
            </p>
            <div class="mt-1.5 space-y-1">
              <NuxtLink
                to="/admin/users?tab=users"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition"
                :class="
                  isNavActive('/admin/users', 'users')
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                "
              >
                <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Pengguna & Akses</span>
              </NuxtLink>

              <NuxtLink
                to="/admin/users?tab=roles"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition"
                :class="
                  isNavActive('/admin/users', 'roles')
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                "
              >
                <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                <span>Matriks Peran</span>
              </NuxtLink>

              <NuxtLink
                to="/admin/users?tab=school"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition"
                :class="
                  isNavActive('/admin/users', 'school')
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                "
              >
                <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 21h18" />
                  <path d="M5 21V7l8-4v18" />
                  <path d="M19 21V11l-6-4" />
                </svg>
                <span>Identitas Sekolah</span>
              </NuxtLink>

              <NuxtLink
                to="/admin/users?tab=deletions"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition"
                :class="
                  isNavActive('/admin/users', 'deletions')
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                "
              >
                <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 11l3 3L22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                <span>Persetujuan Hapus</span>
              </NuxtLink>
            </div>
          </div>

          <div>
            <p class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Data Master
            </p>
            <div class="mt-1.5 space-y-1">
              <NuxtLink
                to="/academic"
                class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
                <span>Data Induk Akademik</span>
              </NuxtLink>
            </div>
          </div>
        </nav>

        <div class="border-t border-slate-200/80 p-3">
          <NuxtLink
            to="/"
            class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <span>Buka Portal Pengguna</span>
            <span aria-hidden="true">↗</span>
          </NuxtLink>
        </div>
      </aside>

      <!-- Area Konten -->
      <div class="flex min-w-0 flex-1 flex-col">
        <header class="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
          <div class="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                aria-label="Buka navigasi Panel Admin"
                class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
                @click="mobileNavOpen = true"
              >
                <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="4" x2="20" y1="6" y2="6" />
                  <line x1="4" x2="20" y1="12" y2="12" />
                  <line x1="4" x2="20" y1="18" y2="18" />
                </svg>
              </button>

              <button
                type="button"
                :aria-expanded="desktopSidebarOpen"
                :aria-label="desktopSidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'"
                :title="desktopSidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'"
                class="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 lg:inline-flex"
                @click="desktopSidebarOpen = !desktopSidebarOpen"
              >
                <svg
                  aria-hidden="true"
                  class="h-4.5 w-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect width="18" height="18" x="3" y="3" rx="2" />
                  <path d="M9 3v18" />
                </svg>
              </button>

              <HeaderQuickSearch v-if="!user?.mustChangePassword" />
            </div>

            <div class="flex items-center">
              <button
                type="button"
                popovertarget="admin-profile-menu-popover"
                class="inline-flex min-h-10 items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-2 text-left shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
              >
                <span
                  aria-hidden="true"
                  class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold"
                  style="background-color: var(--brand-tint); color: var(--brand-primary)"
                >
                  {{ userInitials }}
                </span>
                <span class="font-mono text-xs font-bold uppercase tracking-wide text-slate-900">
                  {{ user?.loginId }}
                </span>
                <svg aria-hidden="true" class="h-3.5 w-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              <div
                id="admin-profile-menu-popover"
                ref="profilePopoverRef"
                popover="auto"
                class="ui-profile-popover"
              >
                <div class="border-b border-slate-100 p-4">
                  <p class="text-sm font-bold text-slate-900">{{ user?.fullName }}</p>
                  <p class="mt-0.5 font-mono text-xs uppercase text-slate-500">
                    {{ user?.loginId }}
                  </p>
                  <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span
                      class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style="background-color: var(--brand-tint); color: var(--brand-primary)"
                    >
                      {{ roleLabelText }}
                    </span>
                  </div>
                </div>

                <div class="space-y-1 p-2">
                  <button
                    v-if="!user?.mustChangePassword"
                    type="button"
                    class="flex min-h-9 w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                    @click="openPasswordDialog"
                  >
                    <span>Ubah Password</span>
                    <span
                      class="tabular-nums rounded-full px-2 py-0.5 text-[10px] font-bold"
                      :class="
                        remainingPasswordChanges > 0
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-100 text-amber-800'
                      "
                    >
                      {{ user?.passwordChangeCount ?? 0 }}/{{ user?.maxPasswordChanges ?? 3 }}
                    </span>
                  </button>

                  <button
                    type="button"
                    class="flex min-h-9 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-700 transition hover:bg-red-50"
                    @click="handleLogout"
                  >
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main class="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <slot />
        </main>
      </div>
    </div>

    <ProfileChangePasswordDialog
      v-if="showPasswordDialog"
      @close="showPasswordDialog = false"
    />

    <LogoutConfirmDialog
      v-if="showLogoutDialog"
      @cancel="showLogoutDialog = false"
      @confirm="confirmLogout"
    />
  </div>
</template>
