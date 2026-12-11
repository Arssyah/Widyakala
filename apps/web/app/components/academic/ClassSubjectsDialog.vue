<script setup lang="ts">
import type {
  ClassSubjectItem,
  SchoolClassItem,
  SubjectItem,
  TeacherOption,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  schoolClass: SchoolClassItem;
  subjects: SubjectItem[];
  teachers: TeacherOption[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  close: [];
  changed: [];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const items = ref<ClassSubjectItem[]>([]);
const loading = ref(true);
const errorMessage = ref('');
const selectedSubjectId = ref(props.subjects[0]?.id ?? '');
const selectedTeacherId = ref('');
const submitting = ref(false);

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

async function loadItems(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ items: ClassSubjectItem[] }>(
      `/api/v1/academic/classes/${props.schoolClass.id}/subjects`,
    );
    items.value = res.items;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat mapel kelas.');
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
  await loadItems();
});

async function saveAssignment(): Promise<void> {
  if (!selectedSubjectId.value) return;
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch(`/api/v1/academic/classes/${props.schoolClass.id}/subjects`, {
      method: 'PUT',
      body: {
        subjectId: selectedSubjectId.value,
        teacherId: selectedTeacherId.value || null,
      },
    });
    await loadItems();
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan mapel kelas.');
  } finally {
    submitting.value = false;
  }
}

async function removeAssignment(itemId: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(
      `/api/v1/academic/classes/${props.schoolClass.id}/subjects/${itemId}`,
      { method: 'DELETE' },
    );
    await loadItems();
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus mapel kelas.');
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="class-subjects-dialog-title"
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
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </svg>
        </div>
        <div>
          <h1 id="class-subjects-dialog-title" class="text-base font-bold text-slate-900 sm:text-lg">
            Mata Pelajaran Kelas {{ props.schoolClass.name }}
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Tahun ajaran {{ props.schoolClass.academicYearName }} · Tingkat {{ props.schoolClass.gradeNumber }}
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
        class="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
      >
        {{ errorMessage }}
      </div>

      <div v-if="loading" class="py-6 text-center text-xs text-slate-500">
        Memuat mata pelajaran kelas...
      </div>

      <div v-else class="divide-y divide-slate-200 rounded-2xl border border-slate-200">
        <div
          v-for="item in items"
          :key="item.id"
          class="flex items-center justify-between gap-3 px-4 py-3 text-sm"
        >
          <div>
            <p class="font-semibold text-slate-900">
              <span class="font-mono text-xs text-slate-500">{{ item.subjectCode }}</span>
              · {{ item.subjectName }}
            </p>
            <p class="text-xs text-slate-500">
              Guru: {{ item.teacherName ?? 'Belum ditetapkan' }}
            </p>
          </div>
          <button
            v-if="props.canEdit"
            type="button"
            class="ui-btn ui-btn-danger ui-btn-sm"
            :aria-label="`Hapus mata pelajaran ${item.subjectName} dari kelas ${props.schoolClass.name}`"
            @click="removeAssignment(item.id)"
          >
            Hapus
          </button>
        </div>

        <div v-if="items.length === 0" class="px-4 py-6 text-center text-xs text-slate-500">
          Belum ada mata pelajaran ditetapkan untuk kelas ini.
        </div>
      </div>

      <form
        v-if="props.canEdit"
        class="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
        @submit.prevent="saveAssignment"
      >
        <div class="sm:col-span-5">
          <label for="cs-subject" class="block text-xs font-semibold text-slate-700">
            Mata Pelajaran
          </label>
          <UiSelect
            id="cs-subject"
            v-model="selectedSubjectId"
            name="subjectId"
            size="sm"
            required
            class="mt-1"
          >
            <option value="" disabled>Pilih mapel...</option>
            <option v-for="s in props.subjects" :key="s.id" :value="s.id">
              {{ s.code }} — {{ s.name }}
            </option>
          </UiSelect>
        </div>

        <div class="sm:col-span-5">
          <label for="cs-teacher" class="block text-xs font-semibold text-slate-700">
            Guru Pengampu
          </label>
          <UiSelect
            id="cs-teacher"
            v-model="selectedTeacherId"
            name="teacherId"
            size="sm"
            class="mt-1"
          >
            <option value="">Belum ditetapkan</option>
            <option v-for="t in props.teachers" :key="t.id" :value="t.id">
              {{ t.fullName }} ({{ t.loginId }})
            </option>
          </UiSelect>
        </div>

        <div class="flex items-end sm:col-span-2">
          <button
            type="submit"
            :disabled="submitting || props.subjects.length === 0"
            class="ui-btn ui-btn-primary ui-btn-sm w-full"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>

    <footer class="ui-modal-footer justify-between">
      <p class="tabular-nums text-xs text-slate-500">
        Total: <strong class="text-slate-800">{{ items.length }}</strong> mata pelajaran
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
