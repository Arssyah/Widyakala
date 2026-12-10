<script setup lang="ts">
import {
  type AppCatalogItem,
  extractApiErrorMessage,
  type RoleWithApps,
  type UserSummary,
} from '~/types/auth';

definePageMeta({ layout: 'admin' });
useHead({ title: 'Panel Admin' });

const { tenant } = useTenant();
const { user } = useAuth();

const users = ref<UserSummary[]>([]);
const roles = ref<RoleWithApps[]>([]);
const apps = ref<AppCatalogItem[]>([]);
const loading = ref(true);
const loadError = ref('');

const activeUsersCount = computed(() => users.value.filter((u) => u.isActive).length);
const inactiveUsersCount = computed(() => users.value.length - activeUsersCount.value);
const mustChangeCount = computed(() => users.value.filter((u) => u.mustChangePassword).length);
const enabledAppsCount = computed(() => apps.value.filter((a) => a.isEnabled).length);

const USER_TYPE_BREAKDOWN = [
  { type: 'admin', label: 'Admin Sistem' },
  { type: 'teacher', label: 'Guru' },
  { type: 'staff', label: 'Staff' },
  { type: 'student', label: 'Murid' },
  { type: 'guardian', label: 'Wali Murid' },
] as const;

const countsByType = computed(() =>
  USER_TYPE_BREAKDOWN.map((item) => ({
    ...item,
    count: users.value.filter((u) => u.userType === item.type).length,
  })),
);

async function loadOverview(): Promise<void> {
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
    loadError.value = extractApiErrorMessage(err, 'Gagal memuat ringkasan Panel Admin.');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadOverview();
});
</script>

<template>
  <div class="space-y-6">
    <section class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span
            class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style="background-color: var(--brand-tint); color: var(--brand-primary)"
          >
            Panel Admin &bull; {{ tenant.name }}
          </span>
          <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Ringkasan Administrasi Sistem
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Selamat datang, {{ user?.fullName }}. Kelola akun, hak akses peran, identitas sekolah, dan data induk dari satu ruang kerja terpisah.
          </p>
        </div>

        <NuxtLink
          to="/admin/users?tab=users"
          class="min-h-10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
          :style="{ backgroundColor: tenant.primaryColor }"
        >
          Kelola Pengguna
        </NuxtLink>
      </div>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      {{ loadError }}
    </div>

    <div
      v-else-if="loading"
      class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
    >
      Memuat ringkasan sistem...
    </div>

    <template v-else>
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Akun</p>
          <p class="mt-2 tabular-nums text-3xl font-bold text-slate-900">{{ users.length }}</p>
          <p class="mt-1 text-xs text-slate-500">
            {{ activeUsersCount }} aktif &bull; {{ inactiveUsersCount }} nonaktif
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Wajib Ganti Password</p>
          <p class="mt-2 tabular-nums text-3xl font-bold text-amber-700">{{ mustChangeCount }}</p>
          <p class="mt-1 text-xs text-slate-500">Akun masih memakai password awal</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Peran Terdaftar</p>
          <p class="mt-2 tabular-nums text-3xl font-bold text-slate-900">{{ roles.length }}</p>
          <p class="mt-1 text-xs text-slate-500">Pengatur izin bawaan modul</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Modul Aktif Sekolah</p>
          <p class="mt-2 tabular-nums text-3xl font-bold text-emerald-700">
            {{ enabledAppsCount }} / {{ apps.length }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Dikonfigurasi lewat tenant sekolah</p>
        </div>
      </section>

      <section class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs lg:col-span-5">
          <h2 class="text-sm font-bold text-slate-900">Komposisi Akun</h2>
          <p class="mt-0.5 text-xs text-slate-500">Distribusi akun berdasarkan tipe pengguna.</p>
          <ul class="mt-4 divide-y divide-slate-100 text-sm">
            <li
              v-for="item in countsByType"
              :key="item.type"
              class="flex items-center justify-between py-2.5"
            >
              <span class="font-medium text-slate-700">{{ item.label }}</span>
              <span class="tabular-nums rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                {{ item.count }}
              </span>
            </li>
          </ul>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs lg:col-span-7">
          <h2 class="text-sm font-bold text-slate-900">Pintasan Administrasi</h2>
          <p class="mt-0.5 text-xs text-slate-500">Akses cepat ke area kerja utama admin.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <NuxtLink
              to="/admin/users?tab=users"
              class="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <p class="font-semibold text-slate-900">Pengguna & Akses</p>
              <p class="mt-1 text-xs text-slate-500">Buat akun, reset password, aktif/nonaktif, dan hapus akun.</p>
            </NuxtLink>

            <NuxtLink
              to="/admin/users?tab=roles"
              class="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <p class="font-semibold text-slate-900">Matriks Akses Peran</p>
              <p class="mt-1 text-xs text-slate-500">Atur modul yang dapat dibuka oleh tiap peran sekolah.</p>
            </NuxtLink>

            <NuxtLink
              to="/admin/users?tab=school"
              class="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <p class="font-semibold text-slate-900">Identitas Sekolah</p>
              <p class="mt-1 text-xs text-slate-500">Ubah nama sekolah, warna tema, dan logo resmi.</p>
            </NuxtLink>

            <NuxtLink
              to="/academic"
              class="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <p class="font-semibold text-slate-900">Data Induk Akademik</p>
              <p class="mt-1 text-xs text-slate-500">Tahun ajaran, kelas, mapel, murid, guru, wali, dan impor CSV.</p>
            </NuxtLink>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
