<script setup lang="ts">
import { extractApiErrorMessage, type UserSummary } from '~/types/auth';

const props = defineProps<{
  user: UserSummary;
}>();

const emit = defineEmits<{
  close: [];
  deleted: [user: UserSummary];
  requested: [user: UserSummary];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const deleting = ref(false);
const requesting = ref(false);
const reason = ref('');
const errorMessage = ref('');

const USER_TYPE_LABELS: Record<string, string> = {
  student: 'Murid',
  teacher: 'Guru',
  guardian: 'Wali Murid',
  staff: 'Staff',
  admin: 'Admin',
};

const userInitial = computed(() => {
  const name = props.user.fullName.trim() || props.user.loginId || 'U';
  return name[0]?.toUpperCase() ?? 'U';
});

const typeLabel = computed(
  () => USER_TYPE_LABELS[props.user.userType] ?? props.user.userType,
);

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

  // Fallback for browsers without native <dialog closedby="any"> light dismiss.
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutsideDialog(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutsideDialog(e, dialog) && !deleting.value) {
        dialog.close();
      }
    });
  }
});

function handleClose(): void {
  if (deleting.value) {
    return;
  }
  emit('close');
}

function handleCancel(): void {
  if (deleting.value) {
    return;
  }
  dialogRef.value?.close();
}

async function submitDeletionRequest(): Promise<void> {
  if (requesting.value || deleting.value) return;
  if (!reason.value.trim()) {
    errorMessage.value = 'Isi alasan penghapusan untuk diajukan ke Kepala Sekolah.';
    return;
  }
  requesting.value = true;
  errorMessage.value = '';
  try {
    await $fetch('/api/v1/user-deletion-requests', {
      method: 'POST',
      body: {
        targetUserId: props.user.id,
        reason: reason.value.trim(),
      },
    });
    requesting.value = false;
    emit('requested', props.user);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(
      err,
      'Gagal mengajukan permohonan hapus akun.',
    );
    requesting.value = false;
  }
}

async function confirmDelete(): Promise<void> {
  if (deleting.value) return;
  deleting.value = true;
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/users/${props.user.id}`, {
      method: 'DELETE',
    });
    deleting.value = false;
    emit('deleted', props.user);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus akun pengguna.');
    deleting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    :closedby="deleting ? 'none' : 'any'"
    aria-labelledby="delete-user-title"
    aria-describedby="delete-user-desc"
    class="m-auto max-h-[90vh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.75rem] border border-slate-200/80 bg-white p-0 text-slate-900 shadow-2xl"
    @close="handleClose"
  >
    <div class="flex flex-col items-center px-7 py-8 text-center sm:px-9 sm:py-9">
      <div
        aria-hidden="true"
        class="flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600 shadow-2xs"
      >
        <svg
          class="h-8 w-8"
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
      </div>

      <h2 id="delete-user-title" class="mt-5 text-xl font-bold tracking-tight text-slate-900">
        Hapus Akun Permanen?
      </h2>

      <p
        id="delete-user-desc"
        class="mt-2.5 max-w-md text-sm leading-relaxed text-slate-600"
      >
        Akun ini beserta data terkaitnya (sesi, peran, profil akademik, absensi, nilai, dan raport)
        akan dihapus permanen dan tidak dapat dikembalikan. Ringkasan penghapusan dicatat di log audit.
      </p>

      <div
        class="mt-5 flex w-full items-center gap-3.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 px-4 py-3.5 text-left"
      >
        <div
          aria-hidden="true"
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-600 text-base font-bold text-white shadow-xs"
        >
          {{ userInitial }}
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-slate-900">
            {{ user.fullName }}
          </p>
          <p class="mt-0.5 truncate font-mono text-xs text-slate-600">
            ID: {{ user.loginId }} &bull; {{ typeLabel }}
          </p>
        </div>
      </div>

      <div class="mt-4 w-full text-left">
        <label for="delete-reason" class="ui-label text-xs">
          Alasan Penghapusan (wajib untuk persetujuan Kepala Sekolah)
        </label>
        <input
          id="delete-reason"
          v-model="reason"
          type="text"
          class="ui-input text-sm"
          placeholder="Contoh: Murid pindah sekolah / akun duplikat"
        >
      </div>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-4 w-full rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs font-medium text-red-800"
      >
        {{ errorMessage }}
      </div>

      <div class="mt-6 flex w-full flex-col gap-2.5">
        <button
          type="button"
          :disabled="deleting || requesting"
          class="ui-btn min-h-11 w-full rounded-2xl bg-amber-600 font-semibold text-white shadow-xs transition hover:bg-amber-700 disabled:opacity-50"
          @click="submitDeletionRequest"
        >
          <span>{{ requesting ? 'Mengajukan...' : 'Ajukan Persetujuan Kepala Sekolah' }}</span>
        </button>
        <div class="grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            autofocus
            :disabled="deleting || requesting"
            class="ui-btn ui-btn-secondary min-h-11 w-full rounded-2xl border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            @click="handleCancel"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="deleting || requesting"
            class="ui-btn min-h-11 w-full rounded-2xl bg-rose-600 font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
            @click="confirmDelete"
          >
            <span>{{ deleting ? 'Menghapus...' : 'Hapus Langsung (Dev)' }}</span>
          </button>
        </div>
      </div>
    </div>
  </dialog>
</template>
