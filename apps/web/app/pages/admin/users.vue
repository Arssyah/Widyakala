<script setup lang="ts">
import {
  type AppCatalogItem,
  extractApiErrorMessage,
  type RoleWithApps,
  type UserSummary,
} from '~/types/auth';

useHead({ title: 'Manajemen Pengguna & Akses' });

const { tenant } = useTenant();
const { user: currentUser } = useAuth();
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
const editingAccessUser = ref<UserSummary | null>(null);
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
          Manajemen Pengguna & Akses
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Kelola akun guru, murid, wali, staf, reset password sementara, dan hak akses aplikasi.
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

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="ui-tabs" role="group" aria-label="Bagian administrasi sistem">
          <button
            type="button"
            :aria-pressed="activeTab === 'users'"
            class="ui-tab"
            @click="activeTab = 'users'"
          >
            <span>Daftar Pengguna</span>
            <span class="ui-tab-count">{{ users.length }}</span>
          </button>
          <button
            type="button"
            :aria-pressed="activeTab === 'roles'"
            class="ui-tab"
            @click="activeTab = 'roles'"
          >
            <span>Matriks Akses Peran</span>
            <span class="ui-tab-count">{{ roles.length }}</span>
          </button>
          <button
            type="button"
            :aria-pressed="activeTab === 'school'"
            class="ui-tab"
            @click="activeTab = 'school'"
          >
            <span>Identitas Sekolah</span>
          </button>
        </div>

        <search v-if="activeTab === 'users'" class="flex flex-wrap items-center gap-2">
          <label for="user-search" class="sr-only">Cari pengguna</label>
          <input
            id="user-search"
            v-model="searchQuery"
            type="search"
            placeholder="Cari nama, ID login, peran..."
            class="ui-input min-h-9 w-56 text-xs"
          />
          <label for="status-filter" class="sr-only">Filter status</label>
          <select
            id="status-filter"
            v-model="statusFilter"
            name="statusFilter"
            class="ui-select ui-select-sm w-auto min-w-32"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </search>
      </div>

      <div v-if="loading" class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Memuat data...
      </div>

      <div
        v-else-if="activeTab === 'users'"
        tabindex="0"
        role="region"
        aria-label="Tabel daftar pengguna"
        class="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm"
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
                <div class="inline-flex flex-wrap justify-end gap-1.5">
                  <button
                    type="button"
                    class="min-h-8 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    @click="editingAccessUser = u"
                  >
                    Peran & Akses
                  </button>
                  <button
                    type="button"
                    class="min-h-8 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    @click="handleResetPassword(u)"
                  >
                    Reset Password
                  </button>
                  <button
                    v-if="u.id !== currentUser?.id"
                    type="button"
                    class="min-h-8 rounded-lg border bg-white px-2.5 py-1 text-xs font-semibold"
                    :class="
                      u.isActive
                        ? 'border-red-200 text-red-700 hover:bg-red-50'
                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    "
                    @click="toggleUserStatus(u)"
                  >
                    {{ u.isActive ? 'Nonaktifkan' : 'Aktifkan' }}
                  </button>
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

    <AdminUserAccessModal
      v-if="editingAccessUser"
      :user="editingAccessUser"
      :roles="roles"
      :apps="apps"
      @close="editingAccessUser = null"
      @saved="handleAccessSaved"
    />
  </div>
</template>
