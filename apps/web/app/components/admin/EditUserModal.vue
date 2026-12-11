<script setup lang="ts">
import {
  extractApiErrorMessage,
  type UserSummary,
  type UserType,
} from '~/types/auth';

const props = defineProps<{
  user: UserSummary;
}>();

const emit = defineEmits<{
  close: [];
  updated: [user: UserSummary];
}>();

const { tenant } = useTenant();
const dialogRef = ref<HTMLDialogElement | null>(null);
const loginId = ref(props.user.loginId);
const fullName = ref(props.user.fullName);
const userType = ref<UserType>(props.user.userType);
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
      if (pressedOutside && isOutsideDialog(e, dialog) && !submitting.value) {
        dialog.close();
      }
    });
  }
});

function closeModal(): void {
  if (submitting.value) return;
  dialogRef.value?.close();
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    const res = await $fetch<{ user: UserSummary }>(`/api/v1/users/${props.user.id}`, {
      method: 'PATCH',
      body: {
        loginId: loginId.value,
        fullName: fullName.value,
        userType: userType.value,
      },
    });
    submitting.value = false;
    emit('updated', res.user);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui data pengguna.');
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    :closedby="submitting ? 'none' : 'any'"
    aria-labelledby="edit-user-dialog-title"
    class="ui-modal w-[min(32rem,calc(100vw-2rem))]"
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
            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            <path d="m15 5 4 4" />
          </svg>
        </div>
        <div>
          <h1 id="edit-user-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Edit Pengguna
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Ubah nama lengkap, ID login, atau jenis pengguna.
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
          <label for="edit-full-name" class="block text-sm font-semibold text-slate-800">
            Nama Lengkap
          </label>
          <input
            id="edit-full-name"
            v-model.trim="fullName"
            name="fullName"
            type="text"
            autofocus
            required
            maxlength="150"
            class="ui-input mt-1.5"
          />
        </div>

        <div>
          <label for="edit-login-id" class="block text-sm font-semibold text-slate-800">
            ID Login (NIS / NIP / Admin)
          </label>
          <input
            id="edit-login-id"
            v-model.trim="loginId"
            name="loginId"
            type="text"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            required
            maxlength="64"
            class="ui-input mt-1.5 font-mono"
          />
        </div>

        <div>
          <label for="edit-user-type" class="block text-sm font-semibold text-slate-800">
            Jenis Pengguna
          </label>
          <UiSelect
            id="edit-user-type"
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
      </div>

      <footer class="ui-modal-footer">
        <button
          type="button"
          :disabled="submitting"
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
          {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </footer>
    </form>
  </dialog>
</template>
