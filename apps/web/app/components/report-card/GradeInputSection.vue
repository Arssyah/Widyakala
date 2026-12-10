<script setup lang="ts">
import type { ClassSubjectItem, SchoolClassItem } from '~/types/academic';
import type { GradeSheetData, ReportPeriod } from '~/types/report-card';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  classes: SchoolClassItem[];
  semesterId: string;
  period: ReportPeriod;
  canEdit: boolean;
}>();

const selectedClassId = ref(props.classes[0]?.id ?? '');
const classSubjects = ref<ClassSubjectItem[]>([]);
const selectedClassSubjectId = ref('');
const sheet = ref<GradeSheetData | null>(null);
const draftScores = ref<Record<string, string>>({});
const draftNotes = ref<Record<string, string>>({});
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

watch(
  () => props.classes,
  (next) => {
    if (!selectedClassId.value && next.length > 0) {
      selectedClassId.value = next[0]!.id;
    }
  },
  { immediate: true },
);

async function loadClassSubjects(): Promise<void> {
  if (!selectedClassId.value) return;
  try {
    const res = await $fetch<{ items: ClassSubjectItem[] }>(
      `/api/v1/academic/classes/${selectedClassId.value}/subjects`,
    );
    classSubjects.value = res.items;
    selectedClassSubjectId.value = res.items[0]?.id ?? '';
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat mapel kelas.');
  }
}

async function loadSheet(): Promise<void> {
  if (!props.semesterId || !selectedClassSubjectId.value) {
    sheet.value = null;
    return;
  }
  loading.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const res = await $fetch<GradeSheetData>('/api/v1/report-card/grades', {
      query: {
        semesterId: props.semesterId,
        classSubjectId: selectedClassSubjectId.value,
        period: props.period,
      },
    });
    sheet.value = res;
    const nextScores: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};
    for (const r of res.rows) {
      nextScores[r.studentId] = r.score !== null ? String(r.score) : '';
      nextNotes[r.studentId] = r.descriptiveNote ?? '';
    }
    draftScores.value = nextScores;
    draftNotes.value = nextNotes;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat lembar nilai.');
  } finally {
    loading.value = false;
  }
}

watch(selectedClassId, () => {
  void loadClassSubjects();
});
watch([selectedClassSubjectId, () => props.semesterId, () => props.period], () => {
  void loadSheet();
});

onMounted(() => {
  void loadClassSubjects();
});

async function saveGrades(): Promise<void> {
  if (!sheet.value || !selectedClassSubjectId.value) return;
  saving.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const entries = sheet.value.rows.map((r) => {
      const raw = (draftScores.value[r.studentId] ?? '').trim();
      const parsed = raw === '' ? null : Number(raw);
      return {
        studentId: r.studentId,
        score: parsed,
        descriptiveNote: draftNotes.value[r.studentId] || undefined,
      };
    });
    const res = await $fetch<{ savedCount: number }>('/api/v1/report-card/grades', {
      method: 'PUT',
      body: {
        semesterId: props.semesterId,
        classSubjectId: selectedClassSubjectId.value,
        period: props.period,
        entries,
      },
    });
    successMessage.value = `Nilai tersimpan untuk ${res.savedCount} murid.`;
    await loadSheet();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan nilai.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="grid gap-4 sm:grid-cols-12">
        <div class="sm:col-span-4">
          <label for="grd-cls" class="block text-xs font-semibold text-slate-700">Kelas</label>
          <select id="grd-cls" v-model="selectedClassId" name="gradeClassId" class="ui-select mt-1">
            <option value="" disabled>Pilih kelas...</option>
            <option v-for="c in props.classes" :key="c.id" :value="c.id">
              {{ c.name }} ({{ c.academicYearName }})
            </option>
          </select>
        </div>

        <div class="sm:col-span-5">
          <label for="grd-subj" class="block text-xs font-semibold text-slate-700">
            Mata Pelajaran Kelas
          </label>
          <select
            id="grd-subj"
            v-model="selectedClassSubjectId"
            name="classSubjectId"
            class="ui-select mt-1"
          >
            <option value="" disabled>Pilih mapel...</option>
            <option v-for="cs in classSubjects" :key="cs.id" :value="cs.id">
              {{ cs.subjectCode }} — {{ cs.subjectName }}
            </option>
          </select>
        </div>

        <div class="flex items-end justify-end sm:col-span-3">
          <button
            v-if="props.canEdit && sheet && sheet.kkm !== null && !sheet.isPeriodLocked && sheet.rows.length > 0"
            type="button"
            :disabled="saving"
            class="ui-btn ui-btn-primary w-full"
            @click="saveGrades"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan Nilai' }}
          </button>
        </div>
      </div>

      <div
        v-if="sheet && sheet.kkm === null"
        role="alert"
        class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
      >
        KKM mata pelajaran ini belum diatur. Atur KKM terlebih dahulu di tab <strong>KKM & Periode</strong> sebelum menginput nilai.
      </div>
      <div
        v-else-if="sheet && sheet.isPeriodLocked"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        Periode input nilai ini sedang dikunci oleh admin.
      </div>
      <p v-else-if="sheet" class="mt-3 text-xs text-slate-600">
        KKM aktif: <strong class="tabular-nums text-slate-900">{{ sheet.kkm }}</strong>
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>
      <div
        v-if="successMessage"
        role="status"
        class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
      >
        {{ successMessage }}
      </div>
    </section>

    <div
      v-if="loading"
      class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
    >
      Memuat lembar nilai...
    </div>

    <div
      v-else-if="sheet"
      tabindex="0"
      role="region"
      aria-labelledby="grade-sheet-caption"
      class="ui-table-wrap"
    >
      <table class="ui-table ui-table-responsive">
        <caption id="grade-sheet-caption" class="visually-hidden">
          Lembar input nilai murid
        </caption>
        <thead>
          <tr>
            <th scope="col">Murid</th>
            <th scope="col" class="w-36">Nilai (0–100)</th>
            <th scope="col">Ketuntasan</th>
            <th scope="col">Catatan Deskriptif</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in sheet.rows" :key="r.studentId">
            <th scope="row">
              <div class="font-semibold text-slate-900">{{ r.fullName }}</div>
              <div class="font-mono text-xs font-normal text-slate-500">{{ r.loginId }}</div>
            </th>
            <td data-label="Nilai">
              <input
                v-model="draftScores[r.studentId]"
                type="number"
                min="0"
                max="100"
                step="0.5"
                :disabled="!props.canEdit || sheet.kkm === null || sheet.isPeriodLocked"
                :aria-label="`Nilai ${r.fullName}`"
                class="ui-input tabular-nums min-h-8 py-1 text-xs"
              />
            </td>
            <td data-label="Ketuntasan" class="text-xs">
              <template v-if="sheet.kkm !== null && draftScores[r.studentId] !== ''">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="
                    Number(draftScores[r.studentId]) >= sheet.kkm
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-red-50 text-red-700'
                  "
                >
                  {{ Number(draftScores[r.studentId]) >= sheet.kkm ? 'Tuntas' : 'Belum Tuntas' }}
                </span>
              </template>
              <span v-else class="text-slate-400">—</span>
            </td>
            <td data-label="Catatan">
              <input
                v-model="draftNotes[r.studentId]"
                type="text"
                :disabled="!props.canEdit || sheet.kkm === null || sheet.isPeriodLocked"
                :aria-label="`Catatan deskriptif ${r.fullName}`"
                placeholder="Capaian / catatan singkat (opsional)"
                class="ui-input min-h-8 py-1 text-xs"
              />
            </td>
          </tr>
          <tr v-if="sheet.rows.length === 0">
            <td colspan="4" class="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada murid aktif di kelas ini.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
