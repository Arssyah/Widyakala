<script setup lang="ts">
import type {
  ClassRosterItem,
  SchoolClassItem,
  StudentDirectoryItem,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  schoolClass: SchoolClassItem;
  students: StudentDirectoryItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  close: [];
  changed: [];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const roster = ref<ClassRosterItem[]>([]);
const loading = ref(true);
const errorMessage = ref('');
const selectedStudentId = ref('');
const submitting = ref(false);

const availableStudents = computed(() => {
  const enrolledIds = new Set(roster.value.map((r) => r.studentId));
  return props.students.filter((s) => !enrolledIds.has(s.id));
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

async function loadRoster(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ students: ClassRosterItem[] }>(
      `/api/v1/academic/classes/${props.schoolClass.id}/students`,
    );
    roster.value = res.students;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat anggota kelas.');
  } finally {
    loading.value = false;
  }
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
  await loadRoster();
});

async function enrollStudent(): Promise<void> {
  if (!selectedStudentId.value) return;
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch(`/api/v1/academic/classes/${props.schoolClass.id}/students`, {
      method: 'POST',
      body: { studentId: selectedStudentId.value },
    });
    selectedStudentId.value = '';
    await loadRoster();
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memasukkan murid ke kelas.');
  } finally {
    submitting.value = false;
  }
}

async function removeStudent(studentId: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(
      `/api/v1/academic/classes/${props.schoolClass.id}/students/${studentId}`,
      { method: 'DELETE' },
    );
    await loadRoster();
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mengeluarkan murid dari kelas.');
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="class-roster-dialog-title"
    class="ui-modal w-[min(38rem,calc(100vw-2rem))]"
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
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <div>
          <h1 id="class-roster-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Anggota Kelas {{ props.schoolClass.name }}
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Tahun ajaran {{ props.schoolClass.academicYearName }} · {{ roster.length }} murid aktif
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

      <div
        v-if="errorMessage"
        role="alert"
        class="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form
        v-if="props.canEdit"
        class="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
        @submit.prevent="enrollStudent"
      >
        <div class="sm:col-span-9">
          <label for="roster-stu" class="block text-xs font-semibold text-slate-700">
            Masukkan / Pindahkan Murid
          </label>
          <UiSelect
            id="roster-stu"
            v-model="selectedStudentId"
            name="studentId"
            size="sm"
            required
            class="mt-1"
          >
            <option value="" disabled>Pilih murid...</option>
            <option v-for="s in availableStudents" :key="s.id" :value="s.id">
              {{ s.fullName }} ({{ s.loginId }}){{ s.currentClassName ? ` — saat ini ${s.currentClassName}` : '' }}
            </option>
          </UiSelect>
        </div>
        <div class="flex items-end sm:col-span-3">
          <button
            type="submit"
            :disabled="submitting || !selectedStudentId"
            class="ui-btn ui-btn-primary ui-btn-sm w-full"
          >
            Masukkan
          </button>
        </div>
      </form>

      <div v-if="loading" class="py-6 text-center text-xs text-slate-500">
        Memuat daftar murid kelas...
      </div>

      <div v-else class="divide-y divide-slate-200 rounded-2xl border border-slate-200">
        <div
          v-for="item in roster"
          :key="item.enrollmentId"
          class="flex items-center justify-between gap-3 px-4 py-3 text-sm"
        >
          <div>
            <p class="font-semibold text-slate-900">
              {{ item.fullName }}
              <span class="ml-1 font-mono text-xs font-normal text-slate-500">
                ({{ item.loginId }})
              </span>
            </p>
            <p class="text-xs text-slate-500">
              Bergabung: {{ item.joinedOn }}{{ item.gender ? ` · ${item.gender}` : '' }}
            </p>
          </div>
          <button
            v-if="props.canEdit"
            type="button"
            class="ui-btn ui-btn-danger ui-btn-sm"
            :aria-label="`Keluarkan ${item.fullName} dari kelas ${props.schoolClass.name}`"
            @click="removeStudent(item.studentId)"
          >
            Keluarkan
          </button>
        </div>

        <div v-if="roster.length === 0" class="px-4 py-6 text-center text-xs text-slate-500">
          Belum ada murid di kelas ini.
        </div>
      </div>
    </div>

    <footer class="ui-modal-footer justify-between">
      <p class="tabular-nums text-xs text-slate-500">
        Total: <strong class="text-slate-800">{{ roster.length }}</strong> murid aktif
      </p>
      <button
        type="button"
        class="ui-btn ui-btn-secondary ui-btn-sm"
        @click="dialogRef?.close()"
      >
        Tutup
      </button>
    </footer>
  </dialog>
</template>
