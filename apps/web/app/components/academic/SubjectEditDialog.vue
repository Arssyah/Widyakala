<script setup lang="ts">
import type { SubjectItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  subject: SubjectItem;
}>();

const emit = defineEmits<{
  close: [];
  saved: [];
}>();

const toast = useToast();
const dialogRef = ref<HTMLDialogElement | null>(null);
const code = ref(props.subject.code);
const name = ref(props.subject.name);
const levelCode = ref(props.subject.levelCode);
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
    await $fetch(`/api/v1/academic/subjects/${props.subject.id}`, {
      method: 'PATCH',
      body: {
        code: code.value,
        name: name.value,
        levelCode: levelCode.value,
      },
    });
    toast.success('Mata pelajaran diperbarui', `${name.value} (${code.value}) berhasil disimpan.`);
    emit('saved');
    dialogRef.value?.close();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui mata pelajaran.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="subject-edit-dialog-title"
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
          <h1 id="subject-edit-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Edit Mata Pelajaran
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Ubah kode, nama, atau jenjang mata pelajaran master.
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
        <label for="edit-subj-code" class="block text-xs font-semibold text-slate-700">
          Kode Mapel
        </label>
        <input
          id="edit-subj-code"
          v-model.trim="code"
          type="text"
          required
          class="ui-input mt-1 font-mono uppercase"
        />
      </div>

      <div>
        <label for="edit-subj-name" class="block text-xs font-semibold text-slate-700">
          Nama Mata Pelajaran
        </label>
        <input
          id="edit-subj-name"
          v-model.trim="name"
          type="text"
          required
          class="ui-input mt-1"
        />
      </div>

      <div>
        <label for="edit-subj-level" class="block text-xs font-semibold text-slate-700">
          Jenjang
        </label>
        <input
          id="edit-subj-level"
          v-model.trim="levelCode"
          type="text"
          required
          class="ui-input mt-1 uppercase"
        />
      </div>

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
