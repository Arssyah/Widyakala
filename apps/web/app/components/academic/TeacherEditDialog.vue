<script setup lang="ts">
import type { TeacherDirectoryItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  teacher: TeacherDirectoryItem;
}>();

const emit = defineEmits<{
  close: [];
  saved: [];
}>();

const toast = useToast();
const dialogRef = ref<HTMLDialogElement | null>(null);
const loginId = ref(props.teacher.loginId);
const fullName = ref(props.teacher.fullName);
const isActive = ref(props.teacher.isActive);
const submitting = ref(false);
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

async function submit(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch(`/api/v1/academic/teachers/${props.teacher.id}`, {
      method: 'PATCH',
      body: {
        loginId: loginId.value,
        fullName: fullName.value,
        isActive: isActive.value,
      },
    });
    toast.success('Data guru diperbarui', `${fullName.value} berhasil disimpan.`);
    emit('saved');
    dialogRef.value?.close();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui data guru.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="teacher-edit-dialog-title"
    class="ui-modal w-[min(30rem,calc(100vw-2rem))]"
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
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </div>
        <div>
          <h1 id="teacher-edit-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Edit Data Guru
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Ubah ID guru, nama lengkap, atau status keaktifan.
          </p>
        </div>
      </div>
      <button
        type="button"
        aria-label="Tutup dialog"
        class="ui-modal-close"
        @click="dialogRef?.close()"
      >
        ✕
      </button>
    </header>

    <form class="space-y-4 p-5" @submit.prevent="submit">
      <div
        v-if="errorMessage"
        role="alert"
        class="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <div>
        <label for="edit-tch-id" class="block text-xs font-semibold text-slate-700">
          NIP / NUPTK / ID Guru
        </label>
        <input
          id="edit-tch-id"
          v-model.trim="loginId"
          type="text"
          required
          class="ui-input mt-1 font-mono uppercase"
        />
      </div>

      <div>
        <label for="edit-tch-name" class="block text-xs font-semibold text-slate-700">
          Nama Lengkap Guru
        </label>
        <input
          id="edit-tch-name"
          v-model.trim="fullName"
          type="text"
          required
          class="ui-input mt-1"
        />
      </div>

      <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
        <input v-model="isActive" type="checkbox" class="h-4 w-4 rounded border-slate-400" />
        <span>Akun guru aktif</span>
      </label>

      <div class="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <button type="button" class="ui-btn ui-btn-secondary" @click="dialogRef?.close()">
          Batal
        </button>
        <button type="submit" :disabled="submitting" class="ui-btn ui-btn-primary">
          {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
