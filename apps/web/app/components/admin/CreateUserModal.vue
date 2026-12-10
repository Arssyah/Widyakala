<script setup lang="ts">
import {
  extractApiErrorMessage,
  type RoleWithApps,
  type UserSummary,
  type UserType,
} from '~/types/auth';

const props = defineProps<{
  roles: RoleWithApps[];
}>();

const emit = defineEmits<{
  close: [];
  created: [payload: { user: UserSummary; temporaryPassword: string }];
}>();

const { tenant } = useTenant();
const dialogRef = ref<HTMLDialogElement | null>(null);
const loginId = ref('');
const fullName = ref('');
const userType = ref<UserType>('teacher');
const selectedRoleIds = ref<string[]>([]);
const submitting = ref(false);
const errorMessage = ref('');

const USER_TYPE_OPTIONS: ReadonlyArray<{ value: UserType; label: string }> = [
  { value: 'teacher', label: 'Guru' },
  { value: 'student', label: 'Murid' },
  { value: 'guardian', label: 'Wali Murid' },
  { value: 'staff', label: 'Staff' },
  { value: 'admin', label: 'Admin Sistem' },
];

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

onMounted(() => {
  const dialog = dialogRef.value;
  if (!dialog) return;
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
});

function closeModal(): void {
  dialogRef.value?.close();
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;

  try {
    const res = await $fetch<{ user: UserSummary; temporaryPassword: string }>(
      '/api/v1/users',
      {
        method: 'POST',
        body: {
          loginId: loginId.value,
          fullName: fullName.value,
          userType: userType.value,
          roleIds: selectedRoleIds.value,
        },
      },
    );
    emit('created', res);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal membuat pengguna baru.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="create-user-dialog-title"
    class="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    @close="emit('close')"
  >
    <div class="p-6 sm:p-7">
      <div class="mb-5 flex items-center justify-between gap-3">
        <h1 id="create-user-dialog-title" class="text-lg font-bold text-slate-900">
          Tambah Pengguna Baru
        </h1>
        <button
          type="button"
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

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label for="new-login-id" class="block text-sm font-semibold text-slate-800">
            ID Login (NIS / NIP)
          </label>
          <input
            id="new-login-id"
            v-model.trim="loginId"
            name="loginId"
            type="text"
            autofocus
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            required
            maxlength="64"
            class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label for="new-full-name" class="block text-sm font-semibold text-slate-800">
            Nama Lengkap
          </label>
          <input
            id="new-full-name"
            v-model.trim="fullName"
            name="fullName"
            type="text"
            required
            maxlength="150"
            class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label for="new-user-type" class="block text-sm font-semibold text-slate-800">
            Jenis Pengguna
          </label>
          <select
            id="new-user-type"
            v-model="userType"
            name="userType"
            class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          >
            <option
              v-for="opt in USER_TYPE_OPTIONS"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <fieldset>
          <legend class="block text-sm font-semibold text-slate-800">Peran</legend>
          <div class="mt-2 grid grid-cols-2 gap-2">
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

        <p class="text-xs text-slate-500">
          Password awal akan digenerate acak oleh sistem dan pengguna wajib menggantinya saat login pertama.
        </p>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            class="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            @click="closeModal"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="min-h-10 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            :style="{ backgroundColor: tenant.primaryColor }"
          >
            {{ submitting ? 'Menyimpan...' : 'Buat Akun' }}
          </button>
        </div>
      </form>
    </div>
  </dialog>
</template>
