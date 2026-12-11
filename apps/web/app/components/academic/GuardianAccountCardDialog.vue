<script setup lang="ts">
import type { GuardianDirectoryItem } from '~/types/academic';

const props = defineProps<{
  guardian: GuardianDirectoryItem;
  temporaryPassword: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const { tenant } = useTenant();
const dialogRef = ref<HTMLDialogElement | null>(null);
const copied = ref(false);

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

async function copyCredentials(): Promise<void> {
  const lines = [
    `Kartu Akun Wali Murid — ${tenant.value.name}`,
    `Nama Wali: ${props.guardian.fullName}`,
    `ID Login: ${props.guardian.loginId}`,
    `Password Sementara: ${props.temporaryPassword}`,
    'Silakan login dan langsung ganti password saat pertama masuk.',
  ];
  await navigator.clipboard.writeText(lines.join('\n'));
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}

function printCard(): void {
  window.print();
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="guardian-card-title"
    class="ui-modal w-[min(34rem,calc(100vw-2rem))]"
    @close="emit('close')"
  >
    <header class="ui-modal-header print:hidden">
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
            <rect width="20" height="14" x="2" y="5" rx="2" />
            <line x1="2" x2="22" y1="10" y2="10" />
          </svg>
        </div>
        <div>
          <h1 id="guardian-card-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Kartu Akun Wali Murid
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Password sementara hanya ditampilkan sekali ini. Cetak atau salin sekarang.
          </p>
        </div>
      </div>

      <button
        type="button"
        autofocus
        aria-label="Tutup"
        title="Tutup"
        class="ui-modal-close"
        @click="dialogRef?.close()"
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

    <div class="ui-modal-body">

      <article
        class="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5"
      >
        <div class="flex items-center gap-3 border-b border-slate-200 pb-3.5">
          <img
            v-if="tenant.logoUrl"
            :src="tenant.logoUrl"
            :alt="`Logo ${tenant.name}`"
            class="h-11 w-11 rounded-xl bg-white p-1 object-contain shadow-xs"
          />
          <div>
            <p class="text-sm font-bold text-slate-900">{{ tenant.name }}</p>
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Kartu Akses Portal Wali Murid
            </p>
          </div>
        </div>

        <dl class="mt-4 space-y-2.5 text-sm">
          <div class="flex items-center justify-between gap-3">
            <dt class="text-xs text-slate-500">Nama Wali</dt>
            <dd class="font-bold text-slate-900">{{ props.guardian.fullName }}</dd>
          </div>
          <div class="flex items-center justify-between gap-3">
            <dt class="text-xs text-slate-500">ID Login</dt>
            <dd class="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-bold text-slate-900 ring-1 ring-slate-200">
              {{ props.guardian.loginId }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-3">
            <dt class="text-xs text-slate-500">Password Sementara</dt>
            <dd class="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-bold text-blue-700 ring-1 ring-blue-200">
              {{ props.temporaryPassword }}
            </dd>
          </div>
        </dl>

        <div
          v-if="props.guardian.students.length > 0"
          class="mt-4 border-t border-slate-200 pt-3"
        >
          <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Murid Terhubung
          </p>
          <ul class="mt-1.5 space-y-1 text-xs text-slate-700">
            <li v-for="s in props.guardian.students" :key="s.studentId">
              <strong>{{ s.fullName }}</strong>
              <span class="font-mono text-slate-500"> ({{ s.loginId }})</span>
              · {{ s.relation }}
            </li>
          </ul>
        </div>

        <p class="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          Demi keamanan, sistem mewajibkan Anda mengganti password ini saat login pertama kali.
        </p>
      </article>
    </div>

    <footer class="ui-modal-footer print:hidden">
      <button
        type="button"
        class="ui-btn ui-btn-secondary ui-btn-sm"
        @click="copyCredentials"
      >
        {{ copied ? 'Tersalin!' : 'Salin Kredensial' }}
      </button>
      <button
        type="button"
        class="ui-btn ui-btn-primary ui-btn-sm"
        @click="printCard"
      >
        Cetak Kartu
      </button>
    </footer>
  </dialog>
</template>
