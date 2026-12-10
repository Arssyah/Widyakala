<script setup lang="ts">
import {
  type AppCatalogItem,
  extractApiErrorMessage,
  type RoleWithApps,
  type UserSummary,
} from '~/types/auth';

definePageMeta({ layout: 'admin' });
useHead({ title: 'Manajemen Pengguna & Akses' });

const { tenant } = useTenant();
const { user: currentUser, fetchMe } = useAuth();
const toast = useToast();

const route = useRoute();
const activeTab = ref<'users' | 'roles' | 'school'>(
  route.query.tab === 'roles' || route.query.tab === 'school' || route.query.tab === 'users'
    ? route.query.tab
    : 'users',
);

watch(
  () => route.query.tab,
  (next) => {
    if (next === 'users' || next === 'roles' || next === 'school') {
      activeTab.value = next;
    }
  },
);
const searchQuery = ref('');
const statusFilter = ref<'all' | 'active' | 'inactive'>('all');
const users = ref<UserSummary[]>([]);
const roles = ref<RoleWithApps[]>([]);
const apps = ref<AppCatalogItem[]>([]);
const loading = ref(true);
const loadError = ref('');
const actionError = ref('');

const showCreateModal = ref(false);
const editingUser = ref<UserSummary | null>(null);
const editingAccessUser = ref<UserSummary | null>(null);
const deletingUser = ref<UserSummary | null>(null);
const tempBanner = ref<{
  title: string;
  loginId: string;
  fullName: string;
  temporaryPassword: string;
} | null>(null);

const filteredUsers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return users.value.filter((u) => {
    if (statusFilter.value === 'active' && !u.isActive) return false;
    if (statusFilter.value === 'inactive' && u.isActive) return false;
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.loginId.toLowerCase().includes(q) ||
      u.roles.some((r) => r.toLowerCase().includes(q))
    );
  });
});

function initialsFor(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

async function loadData(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    const [usersRes, rolesRes, appsRes] = await Promise.all([
      $fetch<{ users: UserSummary[] }>('/api/v1/users'),
      $fetch<{ roles: RoleWithApps[] }>('/api/v1/access/roles'),
      $fetch<{ apps: AppCatalogItem[] }>('/api/v1/access/apps'),
    ]);
    users.value = usersRes.users;
    roles.value = rolesRes.roles;
    apps.value = appsRes.apps;
  } catch (err) {
    loadError.value = extractApiErrorMessage(
      err,
      'Anda tidak memiliki akses ke manajemen pengguna.',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadData();
});

async function handleUserCreated(payload: {
  user: UserSummary;
  temporaryPassword: string;
}): Promise<void> {
  showCreateModal.value = false;
  tempBanner.value = {
    title: 'Akun Pengguna Baru Dibuat',
    loginId: payload.user.loginId,
    fullName: payload.user.fullName,
    temporaryPassword: payload.temporaryPassword,
  };
  toast.success(
    'Pengguna dibuat',
    `Akun ${payload.user.fullName} (${payload.user.loginId}) berhasil dibuat.`,
  );
  await loadData();
}

async function toggleUserStatus(target: UserSummary): Promise<void> {
  actionError.value = '';
  const nextActive = !target.isActive;
  try {
    await $fetch(`/api/v1/users/${target.id}/status`, {
      method: 'PATCH',
      body: { isActive: nextActive },
    });
    await loadData();
    toast.success(
      'Status pengguna diperbarui',
      `${target.fullName} kini berstatus ${nextActive ? 'aktif' : 'nonaktif'}.`,
    );
  } catch (err) {
    actionError.value = extractApiErrorMessage(err, 'Gagal mengubah status pengguna.');
  }
}

async function handleResetPassword(target: UserSummary): Promise<void> {
  actionError.value = '';
  try {
    const res = await $fetch<{ user: UserSummary; temporaryPassword: string }>(
      `/api/v1/users/${target.id}/reset-password`,
      { method: 'POST' },
    );
    tempBanner.value = {
      title: 'Password Sementara Direset',
      loginId: res.user.loginId,
      fullName: res.user.fullName,
      temporaryPassword: res.temporaryPassword,
    };
    toast.success(
      'Password direset',
      `Password sementara baru untuk ${res.user.fullName} siap disalin.`,
    );
    await loadData();
  } catch (err) {
    actionError.value = extractApiErrorMessage(err, 'Gagal mereset password pengguna.');
  }
}

async function toggleRoleApp(role: RoleWithApps, appId: string): Promise<void> {
  actionError.value = '';
  const hasApp = role.appIds.includes(appId);
  const nextAppIds = hasApp
    ? role.appIds.filter((id) => id !== appId)
    : [...role.appIds, appId];

  try {
    await $fetch(`/api/v1/access/roles/${role.id}/apps`, {
      method: 'PUT',
      body: { appIds: nextAppIds },
    });
    role.appIds = nextAppIds;
    toast.success(
      'Akses peran disimpan',
      `Hak akses aplikasi untuk peran ${role.name} diperbarui.`,
    );
  } catch (err) {
    actionError.value = extractApiErrorMessage(err, 'Gagal memperbarui akses peran.');
  }
}

async function handleAccessSaved(): Promise<void> {
  editingAccessUser.value = null;
  toast.success(
    'Akses pengguna disimpan',
    'Perubahan pengecualian akses pengguna telah diterapkan.',
  );
  await loadData();
}

const pageHeading = computed(() => {
  if (activeTab.value === 'roles') {
    return {
      title: 'Matriks Akses Peran',
      subtitle: 'Atur hak akses bawaan aplikasi untuk setiap peran pengguna di sekolah.',
    };
  }
  if (activeTab.value === 'school') {
    return {
      title: 'Identitas Sekolah',
      subtitle: 'Kelola nama resmi sekolah, warna tema, dan logo yang tampil di aplikasi.',
    };
  }
  return {
    title: 'Manajemen Pengguna & Akses',
    subtitle: 'Kelola akun guru, murid, wali, staf, reset password sementara, dan hak akses aplikasi.',
  };
});

async function handleUserUpdated(updated: UserSummary): Promise<void> {
  editingUser.value = null;
  if (updated.id === currentUser.value?.id) {
    await fetchMe();
  }
  toast.success(
    'Pengguna diperbarui',
    `Data akun ${updated.fullName} (${updated.loginId}) berhasil disimpan.`,
  );
  await loadData();
}

async function handleUserDeleted(deleted: UserSummary): Promise<void> {
  deletingUser.value = null;
  toast.success(
    'Akun dihapus',
    `Akun ${deleted.fullName} (${deleted.loginId}) telah dihapus permanen.`,
  );
  await loadData();
}
</script>

<template>
  <div class="space-y-5">
    <section class="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <span
          class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style="background-color: var(--brand-tint); color: var(--brand-primary)"
        >
          Administrasi Sistem
        </span>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {{ pageHeading.title }}
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          {{ pageHeading.subtitle }}
        </p>
      </div>

      <button
        v-if="!loadError && activeTab === 'users'"
        type="button"
        class="min-h-10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
        :style="{ backgroundColor: tenant.primaryColor }"
        @click="showCreateModal = true"
      >
        + Tambah Pengguna
      </button>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      <p class="font-semibold">{{ loadError }}</p>
      <NuxtLink to="/" class="mt-3 inline-block text-xs font-semibold underline">
        Kembali ke Portal Aplikasi
      </NuxtLink>
    </div>

    <template v-else>
      <AdminTempPasswordBanner
        v-if="tempBanner"
        :title="tempBanner.title"
        :login-id="tempBanner.loginId"
        :full-name="tempBanner.fullName"
        :temporary-password="tempBanner.temporaryPassword"
        @close="tempBanner = null"
      />

      <div
        v-if="actionError"
        role="alert"
        class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      >
        {{ actionError }}
      </div>

      <div v-if="loading" class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Memuat data...
      </div>

      <section v-else-if="activeTab === 'users'" class="ui-data-card">
        <search class="flex flex-wrap items-center gap-2.5 border-b border-slate-200 bg-slate-50/60 px-4 py-3.5 sm:px-5">
          <label for="user-search" class="sr-only">Cari pengguna</label>
          <input
            id="user-search"
            v-model="searchQuery"
            type="search"
            placeholder="Cari nama, ID login, peran..."
            class="ui-input min-h-9 w-full text-xs sm:w-72"
          />
          <label for="status-filter" class="sr-only">Filter status</label>
          <select
            id="status-filter"
            v-model="statusFilter"
            name="statusFilter"
            class="ui-select ui-select-sm w-full! sm:w-44!"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </search>

        <div
          tabindex="0"
          role="region"
          aria-label="Tabel daftar pengguna"
          class="max-h-[70vh] overflow-auto"
        >
          <table class="min-w-full border-separate border-spacing-0 text-left text-sm">
          <thead class="sticky top-0 z-10 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th class="border-b border-slate-200 px-4 py-3.5">ID Login</th>
              <th class="border-b border-slate-200 px-4 py-3.5">Pengguna</th>
              <th class="border-b border-slate-200 px-4 py-3.5">Peran</th>
              <th class="border-b border-slate-200 px-4 py-3.5">Status</th>
              <th class="border-b border-slate-200 px-4 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <tr v-for="u in filteredUsers" :key="u.id" class="hover:bg-slate-50/70">
              <td class="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-slate-800">
                {{ u.loginId }}
              </td>
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    {{ initialsFor(u.fullName) }}
                  </span>
                  <div>
                    <p class="font-semibold text-slate-900">{{ u.fullName }}</p>
                    <p class="text-xs text-slate-500">{{ u.userType }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3.5">
                <div class="flex flex-wrap gap-1">
                  <span
                    v-for="r in u.roles"
                    :key="r"
                    class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {{ r }}
                  </span>
                  <span v-if="u.roles.length === 0" class="text-xs text-slate-400">-</span>
                </div>
              </td>
              <td class="whitespace-nowrap px-4 py-3.5">
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="u.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'"
                >
                  <span aria-hidden="true">{{ u.isActive ? '●' : '○' }}</span>
                  <span>{{ u.isActive ? 'Aktif' : 'Nonaktif' }}</span>
                </span>
                <span
                  v-if="u.mustChangePassword"
                  class="ml-1.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
                >
                  Wajib ganti pw
                </span>
              </td>
              <td class="whitespace-nowrap px-4 py-3.5 text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <TableIconButton
                    tooltip="Edit Pengguna"
                    :aria-label="`Edit data akun ${u.fullName}`"
                    variant="neutral"
                    @click="editingUser = u"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </TableIconButton>

                  <TableIconButton
                    tooltip="Peran & Akses"
                    :aria-label="`Atur peran dan akses untuk ${u.fullName}`"
                    variant="neutral"
                    @click="editingAccessUser = u"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </TableIconButton>

                  <TableIconButton
                    tooltip="Reset Password"
                    :aria-label="`Reset password untuk ${u.fullName}`"
                    variant="warning"
                    @click="handleResetPassword(u)"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <circle cx="7.5" cy="15.5" r="5.5" />
                      <path d="m21 2-9.6 9.6" />
                      <path d="m15.5 7.5 3 3L22 7l-3-3" />
                    </svg>
                  </TableIconButton>

                  <TableIconButton
                    v-if="u.id !== currentUser?.id"
                    :tooltip="u.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'"
                    :aria-label="`${u.isActive ? 'Nonaktifkan' : 'Aktifkan'} akun ${u.fullName}`"
                    :variant="u.isActive ? 'danger' : 'success'"
                    @click="toggleUserStatus(u)"
                  >
                    <svg
                      v-if="u.isActive"
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <line x1="17" x2="22" y1="8" y2="13" />
                      <line x1="22" x2="17" y1="8" y2="13" />
                    </svg>
                    <svg
                      v-else
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <polyline points="16 11 18 13 22 9" />
                    </svg>
                  </TableIconButton>

                  <TableIconButton
                    v-if="u.id !== currentUser?.id"
                    tooltip="Hapus Akun"
                    :aria-label="`Hapus permanen akun ${u.fullName}`"
                    variant="danger"
                    @click="deletingUser = u"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      <line x1="10" x2="10" y1="11" y2="17" />
                      <line x1="14" x2="14" y1="11" y2="17" />
                    </svg>
                  </TableIconButton>
                </div>
              </td>
            </tr>
            <tr v-if="filteredUsers.length === 0">
              <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-500">
                Tidak ada pengguna yang cocok dengan pencarian.
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </section>

      <AdminSchoolIdentitySection v-else-if="activeTab === 'school'" />

      <div
        v-else
        tabindex="0"
        role="region"
        aria-label="Matriks akses peran"
        class="overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <table class="min-w-full border-separate border-spacing-0 text-left text-sm">
          <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th class="border-b border-slate-200 px-4 py-3.5">Peran</th>
              <th v-for="app in apps" :key="app.id" class="border-b border-slate-200 px-3 py-3.5 text-center">
                <div>{{ app.name }}</div>
                <div class="text-[10px] font-normal text-slate-400">
                  {{ app.isEnabled ? 'aktif' : 'belum aktif' }}
                </div>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <tr v-for="role in roles" :key="role.id" class="hover:bg-slate-50/70">
              <td class="px-4 py-3.5 font-semibold text-slate-900">
                {{ role.name }}
                <span class="block font-mono text-xs font-normal text-slate-400">{{ role.code }}</span>
              </td>
              <td v-for="app in apps" :key="app.id" class="px-3 py-3.5 text-center">
                <input
                  type="checkbox"
                  :checked="role.appIds.includes(app.id)"
                  :aria-label="`Izinkan ${role.name} membuka ${app.name}`"
                  class="h-4 w-4 rounded border-slate-400"
                  @change="toggleRoleApp(role, app.id)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <AdminCreateUserModal
      v-if="showCreateModal"
      :roles="roles"
      @close="showCreateModal = false"
      @created="handleUserCreated"
    />

    <AdminEditUserModal
      v-if="editingUser"
      :user="editingUser"
      @close="editingUser = null"
      @updated="handleUserUpdated"
    />

    <AdminUserAccessModal
      v-if="editingAccessUser"
      :user="editingAccessUser"
      :roles="roles"
      :apps="apps"
      @close="editingAccessUser = null"
      @saved="handleAccessSaved"
    />

    <AdminDeleteUserModal
      v-if="deletingUser"
      :user="deletingUser"
      @close="deletingUser = null"
      @deleted="handleUserDeleted"
    />
  </div>
</template>
