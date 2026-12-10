<script setup lang="ts">
const emit = defineEmits<{
  cancel: [];
  confirm: [];
}>();

const { user } = useAuth();
const dialogRef = ref<HTMLDialogElement | null>(null);

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  kepala_sekolah: 'Kepala Sekolah',
  guru: 'Guru',
  wali_kelas: 'Wali Kelas',
  staff: 'Staff',
  pustakawan: 'Pustakawan',
  murid: 'Murid',
  wali_murid: 'Wali Murid',
};

const userInitial = computed(() => {
  const name = user.value?.fullName?.trim() || user.value?.loginId || 'U';
  return name[0]?.toUpperCase() ?? 'U';
});

const roleSummary = computed(() => {
  const roles = user.value?.roles ?? [];
  if (roles.length === 0) {
    return user.value?.userType ?? '';
  }
  return roles.map((r) => ROLE_LABELS[r] ?? r).join(', ');
});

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
      if (pressedOutside && isOutsideDialog(e, dialog)) {
        dialog.close();
      }
    });
  }
});

function handleClose(): void {
  const dialog = dialogRef.value;
  const confirmed = dialog?.returnValue === 'confirm';
  if (dialog) {
    // Reset returnValue so a subsequent Esc dismissal cannot inherit a stale value.
    dialog.returnValue = '';
  }

  if (confirmed) {
    emit('confirm');
  } else {
    emit('cancel');
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="logout-confirm-title"
    aria-describedby="logout-confirm-desc"
    class="m-auto max-h-[90vh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.75rem] border border-slate-200/80 bg-white p-0 text-slate-900 shadow-2xl"
    @close="handleClose"
  >
    <div class="flex flex-col items-center px-7 py-8 text-center sm:px-9 sm:py-9">
      <div
        aria-hidden="true"
        class="relative flex h-18 w-18 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50/90 text-rose-600 shadow-2xs"
      >
        <svg
          class="h-8 w-8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.1"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" x2="9" y1="12" y2="12" />
        </svg>

        <span
          class="absolute -right-1.5 -bottom-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm ring-2 ring-white"
        >
          <svg
            class="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 2v10" />
            <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
          </svg>
        </span>
      </div>

      <h1 id="logout-confirm-title" class="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        Keluar Aplikasi?
      </h1>

      <p
        id="logout-confirm-desc"
        class="mt-2.5 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base"
      >
        Sesi aktif Anda akan diakhiri. Pastikan semua perubahan data telah tersimpan sebelum keluar.
      </p>

      <div
        v-if="user"
        class="mt-6 flex w-full items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3.5 text-left"
      >
        <div
          aria-hidden="true"
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow-xs"
          style="background-color: var(--brand-primary)"
        >
          {{ userInitial }}
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-slate-900">
            {{ user.fullName }}
          </p>
          <p class="mt-0.5 truncate font-mono text-xs uppercase text-slate-500">
            ID: {{ user.loginId }}
            <template v-if="roleSummary"> &bull; {{ roleSummary }}</template>
          </p>
        </div>
      </div>

      <form method="dialog" class="mt-7 grid w-full grid-cols-2 gap-3.5">
        <button
          value="cancel"
          autofocus
          class="ui-btn ui-btn-secondary min-h-12 w-full rounded-2xl border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
        >
          Batal
        </button>
        <button
          value="confirm"
          class="ui-btn ui-btn-primary min-h-12 w-full rounded-2xl"
        >
          <svg
            aria-hidden="true"
            class="h-4.5 w-4.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.1"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" x2="9" y1="12" y2="12" />
          </svg>
          <span>Keluar</span>
        </button>
      </form>
    </div>
  </dialog>
</template>
