<script setup lang="ts">
import {
  type AppCatalogItem,
  extractApiErrorMessage,
  type RoleWithApps,
  type UserAppOverrideInput,
  type UserSummary,
} from '~/types/auth';

const props = defineProps<{
  user: UserSummary;
  roles: RoleWithApps[];
  apps: AppCatalogItem[];
}>();

const emit = defineEmits<{
  close: [];
  saved: [];
}>();

const { tenant } = useTenant();
const dialogRef = ref<HTMLDialogElement | null>(null);
const selectedRoleIds = ref<string[]>(
  props.roles.filter((r) => props.user.roles.includes(r.code)).map((r) => r.id),
);

const manualOverrides = ref<Record<string, boolean>>({});

const roleAllowedAppIds = computed(() => {
  const allowed = new Set<string>();
  for (const role of props.roles) {
    if (selectedRoleIds.value.includes(role.id)) {
      for (const appId of role.appIds) {
        allowed.add(appId);
      }
    }
  }
  return allowed;
});

function isAppAllowed(appId: string): boolean {
  if (appId in manualOverrides.value) {
    return Boolean(manualOverrides.value[appId]);
  }
  return roleAllowedAppIds.value.has(appId);
}

function isCustomOverride(appId: string): boolean {
  return isAppAllowed(appId) !== roleAllowedAppIds.value.has(appId);
}

function setAppAccess(appId: string, allow: boolean): void {
  const roleDefault = roleAllowedAppIds.value.has(appId);
  if (allow === roleDefault) {
    const next = { ...manualOverrides.value };
    delete next[appId];
    manualOverrides.value = next;
    return;
  }
  manualOverrides.value = {
    ...manualOverrides.value,
    [appId]: allow,
  };
}

const submitting = ref(false);
const loadingOverrides = ref(true);
const errorMessage = ref('');

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

onMounted(async () => {
  const dialog = dialogRef.value;
  if (dialog) {
    dialog.showModal();
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutsideDialog(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutsideDialog(e, dialog)) {
          dialog.close();
        }
      });
    }
  }

  try {
    const res = await $fetch<{ overrides: UserAppOverrideInput[] }>(
      `/api/v1/access/users/${props.user.id}/apps`,
    );
    const loaded: Record<string, boolean> = {};
    for (const item of res.overrides) {
      loaded[item.appId] = item.isAllowed;
    }
    manualOverrides.value = loaded;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat pengecualian akses.');
  } finally {
    loadingOverrides.value = false;
  }
});

function closeModal(): void {
  dialogRef.value?.close();
}

async function handleSave(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;

  try {
    await $fetch(`/api/v1/access/users/${props.user.id}/roles`, {
      method: 'PUT',
      body: { roleIds: selectedRoleIds.value },
    });

    const overrides: UserAppOverrideInput[] = [];
    for (const app of props.apps) {
      const effective = isAppAllowed(app.id);
      const roleDefault = roleAllowedAppIds.value.has(app.id);
      if (effective !== roleDefault) {
        overrides.push({ appId: app.id, isAllowed: effective });
      }
    }

    await $fetch(`/api/v1/access/users/${props.user.id}/apps`, {
      method: 'PUT',
      body: { overrides },
    });

    emit('saved');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan hak akses pengguna.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="user-access-dialog-title"
    class="m-auto max-h-[90vh] w-[min(60rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    @close="emit('close')"
  >
    <div class="p-6 sm:p-7">
      <div class="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 id="user-access-dialog-title" class="text-lg font-bold text-slate-900">
            Atur Peran & Pengecualian Akses
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            {{ props.user.fullName }} (<span class="font-mono">{{ props.user.loginId }}</span>)
          </p>
        </div>
        <button
          type="button"
          autofocus
          aria-label="Tutup"
          title="Tutup"
          class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          @click="closeModal"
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
            <line x1="18" x2="6" y1="6" y2="18" />
            <line x1="6" x2="18" y1="6" y2="18" />
          </svg>
        </button>
      </div>

      <div
        v-if="errorMessage"
        role="alert"
        class="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
      >
        {{ errorMessage }}
      </div>

      <div class="space-y-5">
        <fieldset>
          <legend class="text-sm font-semibold text-slate-800">Peran Pengguna</legend>
          <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label
              v-for="role in props.roles"
              :key="role.id"
              class="ui-check-card"
            >
              <input
                v-model="selectedRoleIds"
                type="checkbox"
                :value="role.id"
                class="h-4 w-4 shrink-0 rounded border-slate-400"
              />
              <span class="truncate">{{ role.name }}</span>
            </label>
          </div>
        </fieldset>

        <div>
          <h2 class="text-sm font-semibold text-slate-800">Akses Aplikasi</h2>
          <p class="mt-0.5 text-xs text-slate-500">
            Otomatis mengikuti peran yang dipilih; ubah ke Izinkan/Tolak untuk pengecualian khusus pengguna ini (aplikasi nonaktif di sekolah tetap terkunci).
          </p>
          <div class="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
            <div
              v-for="app in props.apps"
              :key="app.id"
              class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="truncate font-medium text-slate-800">{{ app.name }}</span>
                  <span
                    v-if="isCustomOverride(app.id)"
                    class="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                  >
                    Khusus
                  </span>
                </div>
                <span v-if="!app.isEnabled" class="text-xs text-slate-400">(nonaktif)</span>
              </div>

              <div
                role="radiogroup"
                :aria-label="`Akses ${app.name}`"
                class="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-xs font-semibold"
              >
                <label
                  class="cursor-pointer rounded-lg px-2.5 py-1.5 transition"
                  :class="
                    isAppAllowed(app.id)
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  "
                >
                  <input
                    type="radio"
                    :name="`app-access-${app.id}`"
                    :checked="isAppAllowed(app.id)"
                    class="sr-only"
                    @change="setAppAccess(app.id, true)"
                  />
                  <span>Izinkan</span>
                </label>
                <label
                  class="cursor-pointer rounded-lg px-2.5 py-1.5 transition"
                  :class="
                    !isAppAllowed(app.id)
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  "
                >
                  <input
                    type="radio"
                    :name="`app-access-${app.id}`"
                    :checked="!isAppAllowed(app.id)"
                    class="sr-only"
                    @change="setAppAccess(app.id, false)"
                  />
                  <span>Tolak</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            @click="closeModal"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="submitting || loadingOverrides"
            class="min-h-10 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            :style="{ backgroundColor: tenant.primaryColor }"
            @click="handleSave"
          >
            {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
          </button>
        </div>
      </div>
    </div>
  </dialog>
</template>
