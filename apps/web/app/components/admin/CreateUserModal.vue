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
    class="ui-modal w-[min(34rem,calc(100vw-2rem))]"
    @close="emit('close')"
  >
    <header class="ui-modal-header">
      <div class="flex items-start gap-3">
        <div aria-hidden="true" class="ui-modal-icon">
          <svg
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <line x1="19" x2="19" y1="8" y2="14" />
            <line x1="22" x2="16" y1="11" y2="11" />
          </svg>
        </div>
        <div>
          <h1 id="create-user-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Tambah Pengguna Baru
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Password sementara acak digenerate otomatis saat akun dibuat.
          </p>
        </div>
      </div>

      <button
        type="button"
        aria-label="Tutup"
        title="Tutup"
        class="ui-modal-close"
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
    </header>

    <form class="flex min-h-0 flex-1 flex-col" @submit.prevent="handleSubmit">
      <div class="ui-modal-body space-y-4">
        <div
          v-if="errorMessage"
          role="alert"
          class="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {{ errorMessage }}
        </div>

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
            class="ui-input mt-1.5 font-mono"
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
            class="ui-input mt-1.5"
          />
        </div>

        <div>
          <label for="new-user-type" class="block text-sm font-semibold text-slate-800">
            Jenis Pengguna
          </label>
          <UiSelect
            id="new-user-type"
            v-model="userType"
            name="userType"
            class="mt-1.5"
          >
            <option
              v-for="opt in USER_TYPE_OPTIONS"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </UiSelect>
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
      </div>

      <footer class="ui-modal-footer justify-between">
        <p class="text-[11px] text-slate-500">
          Wajib ganti password saat login pertama.
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="ui-btn ui-btn-secondary ui-btn-sm"
            @click="closeModal"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="ui-btn ui-btn-primary ui-btn-sm"
          >
            {{ submitting ? 'Menyimpan...' : 'Buat Akun' }}
          </button>
        </div>
      </footer>
    </form>
  </dialog>
</template>
