<script setup lang="ts">
import type { AppCatalogItem, RoleWithApps } from '~/types/auth';

const props = defineProps<{
  roles: RoleWithApps[];
  apps: AppCatalogItem[];
}>();

const emit = defineEmits<{
  toggle: [role: RoleWithApps, appId: string];
}>();

const searchQuery = ref('');
const appFilter = ref<'all' | 'enabled'>('all');
const pendingKey = ref<string | null>(null);

const filteredRoles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return props.roles;
  return props.roles.filter(
    (role) =>
      role.name.toLowerCase().includes(q) ||
      role.code.toLowerCase().includes(q),
  );
});

const visibleApps = computed(() =>
  appFilter.value === 'enabled'
    ? props.apps.filter((app) => app.isEnabled)
    : props.apps,
);

const enabledAppsCount = computed(
  () => props.apps.filter((app) => app.isEnabled).length,
);

function enabledAccessCount(role: RoleWithApps): number {
  return visibleApps.value.filter((app) => role.appIds.includes(app.id)).length;
}

function handleToggle(role: RoleWithApps, appId: string): void {
  const key = `${role.id}:${appId}`;
  pendingKey.value = key;
  emit('toggle', role, appId);
  setTimeout(() => {
    if (pendingKey.value === key) {
      pendingKey.value = null;
    }
  }, 350);
}
</script>

<template>
  <section class="ui-data-card">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 sm:px-5">
      <div class="flex flex-wrap items-center gap-2.5">
        <label for="role-matrix-search" class="sr-only">Cari peran</label>
        <input
          id="role-matrix-search"
          v-model="searchQuery"
          type="search"
          placeholder="Cari nama atau kode peran..."
          class="ui-input min-h-9 w-full text-xs sm:w-64"
        />

        <div
          role="group"
          aria-label="Filter modul"
          class="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-2xs"
        >
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 transition"
            :class="
              appFilter === 'all'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            "
            @click="appFilter = 'all'"
          >
            Semua Modul ({{ apps.length }})
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 transition"
            :class="
              appFilter === 'enabled'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            "
            @click="appFilter = 'enabled'"
          >
            Aktif di Sekolah ({{ enabledAppsCount }})
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>Modul aktif</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          <span>Belum aktif di tenant</span>
        </span>
      </div>
    </div>

    <div
      tabindex="0"
      role="region"
      aria-label="Matriks akses peran"
      class="max-h-[72vh] overflow-auto"
    >
      <table class="min-w-full border-separate border-spacing-0 text-left text-sm">
        <thead class="sticky top-0 z-20 bg-slate-50/95 text-xs font-semibold text-slate-600 backdrop-blur-xs">
          <tr>
            <th
              class="sticky left-0 z-30 min-w-52 border-b border-r border-slate-200 bg-slate-50 px-4 py-3.5 uppercase tracking-wide"
            >
              Peran Pengguna
            </th>
            <th
              v-for="app in visibleApps"
              :key="app.id"
              class="min-w-36 border-b border-slate-200 px-3 py-3 text-center align-top"
              :class="!app.isEnabled ? 'bg-slate-100/60' : ''"
            >
              <div class="flex flex-col items-center gap-1.5">
                <AppModuleIcon :code="app.code" class="h-8! w-8! rounded-lg!" />
                <span class="line-clamp-2 text-xs font-bold leading-snug text-slate-800">
                  {{ app.name }}
                </span>
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  :class="
                    app.isEnabled
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 ring-inset'
                      : 'bg-slate-200/70 text-slate-500'
                  "
                >
                  {{ app.isEnabled ? 'Aktif' : 'Nonaktif' }}
                </span>
              </div>
            </th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-200">
          <tr
            v-for="role in filteredRoles"
            :key="role.id"
            class="group transition-colors hover:bg-slate-50/80"
          >
            <td
              class="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-3.5 transition-colors group-hover:bg-slate-50"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <p class="truncate font-semibold text-slate-900">{{ role.name }}</p>
                  <p class="mt-0.5 font-mono text-[11px] text-slate-400">{{ role.code }}</p>
                </div>
                <span
                  class="tabular-nums shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style="background-color: var(--brand-tint); color: var(--brand-primary)"
                >
                  {{ enabledAccessCount(role) }}/{{ visibleApps.length }}
                </span>
              </div>
            </td>

            <td
              v-for="app in visibleApps"
              :key="app.id"
              class="px-3 py-3.5 text-center"
              :class="!app.isEnabled ? 'bg-slate-50/60' : ''"
            >
              <button
                type="button"
                role="switch"
                :aria-checked="role.appIds.includes(app.id)"
                :aria-label="`Izinkan ${role.name} membuka ${app.name}`"
                class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
                :class="[
                  role.appIds.includes(app.id)
                    ? app.isEnabled
                      ? ''
                      : 'bg-slate-500'
                    : 'bg-slate-200 hover:bg-slate-300',
                  pendingKey === `${role.id}:${app.id}` ? 'opacity-70' : '',
                ]"
                :style="
                  role.appIds.includes(app.id) && app.isEnabled
                    ? { backgroundColor: 'var(--brand-primary)' }
                    : undefined
                "
                @click="handleToggle(role, app.id)"
              >
                <span
                  aria-hidden="true"
                  class="pointer-events-none inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-sm ring-0 transition duration-150"
                  :class="role.appIds.includes(app.id) ? 'translate-x-5' : 'translate-x-0'"
                >
                  <svg
                    v-if="role.appIds.includes(app.id)"
                    class="h-3 w-3"
                    :class="app.isEnabled ? '' : 'text-slate-500'"
                    :style="app.isEnabled ? { color: 'var(--brand-primary)' } : undefined"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              </button>
            </td>
          </tr>

          <tr v-if="filteredRoles.length === 0">
            <td
              :colspan="visibleApps.length + 1"
              class="px-4 py-8 text-center text-sm text-slate-500"
            >
              Tidak ada peran yang cocok dengan pencarian.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
