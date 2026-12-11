<script setup lang="ts">
import type { AcademicYearItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  year: AcademicYearItem;
}>();

const emit = defineEmits<{
  close: [];
  saved: [];
}>();

const toast = useToast();
const dialogRef = ref<HTMLDialogElement | null>(null);

const ganjil = props.year.semesters.find((s) => s.name === 'Ganjil');
const genap = props.year.semesters.find((s) => s.name === 'Genap');

const name = ref(props.year.name);
const ganjilStartsOn = ref(ganjil?.startsOn ?? props.year.startsOn);
const ganjilEndsOn = ref(ganjil?.endsOn ?? '');
const genapStartsOn = ref(genap?.startsOn ?? '');
const genapEndsOn = ref(genap?.startsOn && genap?.endsOn ? genap.endsOn : '');
const submitting = ref(false);
const errorMessage = ref('');

function nextDayIso(iso: string): string | null {
  if (!iso) return null;
  const parts = iso.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (!y || !m || !d) return null;
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().slice(0, 10);
}

const ganjilReady = computed(() => Boolean(ganjilStartsOn.value && ganjilEndsOn.value));

watch(ganjilStartsOn, (val) => {
  if (!val || (ganjilEndsOn.value && ganjilEndsOn.value <= val)) {
    ganjilEndsOn.value = '';
  }
});

watch(ganjilEndsOn, (val) => {
  if (!val || (genapStartsOn.value && genapStartsOn.value <= val)) {
    genapStartsOn.value = '';
  }
});

watch(genapStartsOn, (val) => {
  if (!val || (genapEndsOn.value && genapEndsOn.value <= val)) {
    genapEndsOn.value = '';
  }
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
    await $fetch(`/api/v1/academic/years/${props.year.id}`, {
      method: 'PATCH',
      body: {
        name: name.value,
        ganjilStartsOn: ganjilStartsOn.value,
        ganjilEndsOn: ganjilEndsOn.value,
        genapStartsOn: genapStartsOn.value,
        genapEndsOn: genapEndsOn.value,
      },
    });
    toast.success('Tahun ajaran diperbarui', `Perubahan pada ${name.value} berhasil disimpan.`);
    emit('saved');
    dialogRef.value?.close();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui tahun ajaran.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="year-edit-dialog-title"
    class="ui-modal w-[min(36rem,calc(100vw-2rem))]"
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
          <h1 id="year-edit-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Edit Tahun Ajaran {{ props.year.name }}
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Rentang tahun ajaran otomatis mengikuti awal Semester Ganjil hingga akhir Semester Genap.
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
        <label for="edit-ay-name" class="block text-xs font-semibold text-slate-700">
          Nama Tahun Ajaran
        </label>
        <input
          id="edit-ay-name"
          v-model.trim="name"
          type="text"
          required
          class="ui-input mt-1"
        />
      </div>

      <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
        <div>
          <p class="text-xs font-semibold text-slate-800">Semester Ganjil</p>
          <div class="mt-1.5 grid grid-cols-2 gap-3">
            <div>
              <label for="edit-ganjil-start" class="block text-[11px] font-medium text-slate-600">
                Mulai
              </label>
              <UiDatePicker
                id="edit-ganjil-start"
                v-model="ganjilStartsOn"
                size="sm"
                required
                class="mt-1"
              />
            </div>
            <div>
              <label for="edit-ganjil-end" class="block text-[11px] font-medium text-slate-600">
                Selesai
              </label>
              <UiDatePicker
                id="edit-ganjil-end"
                v-model="ganjilEndsOn"
                size="sm"
                :disabled="!ganjilStartsOn"
                :min="nextDayIso(ganjilStartsOn)"
                required
                class="mt-1"
              />
            </div>
          </div>
        </div>

        <div class="border-t border-slate-200/80 pt-3">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-semibold text-slate-800">Semester Genap</p>
            <span v-if="!ganjilReady" class="text-[11px] text-slate-500">
              Isi Semester Ganjil dulu
            </span>
          </div>
          <div class="mt-1.5 grid grid-cols-2 gap-3">
            <div>
              <label for="edit-genap-start" class="block text-[11px] font-medium text-slate-600">
                Mulai
              </label>
              <UiDatePicker
                id="edit-genap-start"
                v-model="genapStartsOn"
                size="sm"
                :disabled="!ganjilReady"
                :min="nextDayIso(ganjilEndsOn)"
                required
                class="mt-1"
              />
            </div>
            <div>
              <label for="edit-genap-end" class="block text-[11px] font-medium text-slate-600">
                Selesai
              </label>
              <UiDatePicker
                id="edit-genap-end"
                v-model="genapEndsOn"
                size="sm"
                :disabled="!ganjilReady || !genapStartsOn"
                :min="nextDayIso(genapStartsOn)"
                required
                class="mt-1"
              />
            </div>
          </div>
        </div>
      </div>

      <p class="text-[11px] text-slate-500">
        Jika tanggal hari ini masuk ke rentang salah satu semester, sistem otomatis mengaktifkannya.
      </p>

      <div class="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          class="ui-btn ui-btn-secondary"
          @click="dialogRef?.close()"
        >
          Batal
        </button>
        <button
          type="submit"
          :disabled="submitting"
          class="ui-btn ui-btn-primary"
        >
          {{ submitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
