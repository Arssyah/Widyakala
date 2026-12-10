<script setup lang="ts">
import type { SchoolClassItem } from '~/types/academic';
import type { ClassReportSummaryRow, ReportPeriod } from '~/types/report-card';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  classes: SchoolClassItem[];
  semesterId: string;
  period: ReportPeriod;
  canFinalize: boolean;
}>();

const selectedClassId = ref(props.classes[0]?.id ?? '');
const rows = ref<ClassReportSummaryRow[]>([]);
const showRanking = ref(true);
const noteDrafts = ref<Record<string, string>>({});
const loading = ref(false);
const finalizing = ref(false);
const errorMessage = ref('');
const successMessage = ref('');
const previewStudentId = ref<string | null>(null);

watch(
  () => props.classes,
  (next) => {
    if (!selectedClassId.value && next.length > 0) {
      selectedClassId.value = next[0]!.id;
    }
  },
  { immediate: true },
);

async function loadReports(): Promise<void> {
  if (!selectedClassId.value || !props.semesterId) {
    rows.value = [];
    return;
  }
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ rows: ClassReportSummaryRow[]; showRanking: boolean }>(
      `/api/v1/report-card/class/${selectedClassId.value}`,
      { query: { semesterId: props.semesterId, period: props.period } },
    );
    rows.value = res.rows;
    showRanking.value = res.showRanking;
    const nextNotes: Record<string, string> = {};
    for (const r of res.rows) {
      nextNotes[r.studentId] = r.homeroomNote ?? '';
    }
    noteDrafts.value = nextNotes;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat peringkat & raport kelas.');
  } finally {
    loading.value = false;
  }
}

watch([selectedClassId, () => props.semesterId, () => props.period], () => {
  void loadReports();
});

onMounted(() => {
  void loadReports();
});

async function saveNote(studentId: string): Promise<void> {
  errorMessage.value = '';
  successMessage.value = '';
  try {
    await $fetch('/api/v1/report-card/homeroom-note', {
      method: 'PUT',
      body: {
        semesterId: props.semesterId,
        classId: selectedClassId.value,
        studentId,
        period: props.period,
        homeroomNote: noteDrafts.value[studentId] || '',
      },
    });
    successMessage.value = 'Catatan wali kelas disimpan.';
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan catatan wali kelas.');
  }
}

async function finalizeClass(): Promise<void> {
  if (!selectedClassId.value || !props.semesterId) return;
  finalizing.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const res = await $fetch<{ finalizedCount: number }>('/api/v1/report-card/finalize', {
      method: 'POST',
      body: {
        semesterId: props.semesterId,
        classId: selectedClassId.value,
        period: props.period,
      },
    });
    successMessage.value = `Raport difinalkan (snapshot tersimpan) untuk ${res.finalizedCount} murid.`;
    await loadReports();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memfinalkan raport kelas.');
  } finally {
    finalizing.value = false;
  }
}
</script>

<template>
  <div>
    <section class="ui-data-card">
      <div class="border-b border-slate-200 bg-slate-50/50 p-5">
        <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="w-full max-w-sm">
          <label for="rep-cls" class="block text-xs font-semibold text-slate-700">
            Pilih Kelas
          </label>
          <select id="rep-cls" v-model="selectedClassId" name="reportClassId" class="ui-select mt-1">
            <option value="" disabled>Pilih kelas...</option>
            <option v-for="c in props.classes" :key="c.id" :value="c.id">
              {{ c.name }} ({{ c.academicYearName }})
            </option>
          </select>
        </div>

        <button
          v-if="props.canFinalize && rows.length > 0"
          type="button"
          :disabled="finalizing"
          class="ui-btn ui-btn-primary"
          @click="finalizeClass"
        >
          {{ finalizing ? 'Memfinalkan...' : 'Finalkan Raport Kelas (Snapshot)' }}
        </button>
      </div>

      <p class="mt-3 text-xs text-slate-500">
        Peringkat diurutkan dari <strong>total nilai tertinggi</strong>, lalu jumlah <strong>alpa paling sedikit</strong>. Peringkat tingkat membandingkan kelas paralel dalam satu tingkat yang sama.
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
      </div>

      <div
        v-if="loading"
        class="p-8 text-center text-sm text-slate-500"
      >
        Menghitung peringkat & raport...
      </div>

      <div
        v-else
        tabindex="0"
        role="region"
        aria-labelledby="rankings-table-caption"
        class="ui-table-wrap ui-table-wrap-flush"
      >
      <table class="ui-table ui-table-responsive">
        <caption id="rankings-table-caption" class="visually-hidden">
          Peringkat dan status raport murid
        </caption>
        <thead>
          <tr>
            <th scope="col">Murid</th>
            <th scope="col" class="text-right">Total Nilai</th>
            <th scope="col" class="text-right">Alpa</th>
            <th v-if="showRanking" scope="col">Peringkat</th>
            <th scope="col">Catatan Wali Kelas</th>
            <th scope="col" class="text-right">Status & Cetak</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.studentId">
            <th scope="row">
              <div class="font-semibold text-slate-900">{{ r.fullName }}</div>
              <div class="font-mono text-xs font-normal text-slate-500">{{ r.loginId }}</div>
            </th>
            <td data-label="Total Nilai" class="tabular-nums text-right font-bold text-slate-900">
              {{ r.totalScore }}
              <span class="block text-[11px] font-normal text-slate-500">
                Avg {{ r.averageScore }}
              </span>
            </td>
            <td data-label="Alpa" class="tabular-nums text-right font-semibold text-red-700">
              {{ r.alpaCount }}
            </td>
            <td v-if="showRanking" data-label="Peringkat" class="tabular-nums text-xs">
              <div>Kelas: <strong>#{{ r.classRank }}</strong> / {{ r.classTotal }}</div>
              <div class="text-slate-500">Tingkat: <strong>#{{ r.gradeRank }}</strong> / {{ r.gradeTotal }}</div>
            </td>
            <td data-label="Catatan Wali">
              <div class="flex items-center gap-1.5">
                <input
                  v-model="noteDrafts[r.studentId]"
                  type="text"
                  :disabled="!props.canFinalize"
                  :aria-label="`Catatan wali kelas untuk ${r.fullName}`"
                  placeholder="Catatan wali kelas..."
                  class="ui-input min-h-8 py-1 text-xs"
                />
                <TableIconButton
                  v-if="props.canFinalize"
                  tooltip="Simpan Catatan Wali"
                  :aria-label="`Simpan catatan wali untuk ${r.fullName}`"
                  variant="neutral"
                  @click="saveNote(r.studentId)"
                >
                  <svg
                    aria-hidden="true"
                    class="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                </TableIconButton>
              </div>
            </td>
            <td data-label="Raport" class="text-right">
              <div class="inline-flex flex-wrap items-center justify-end gap-1.5">
                <span
                  class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase"
                  :class="r.status === 'final' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'"
                >
                  {{ r.status }}
                </span>
                <TableIconButton
                  tooltip="Lihat & Cetak Raport"
                  :aria-label="`Lihat dan cetak raport ${r.fullName}`"
                  variant="primary"
                  @click="previewStudentId = r.studentId"
                >
                  <svg
                    aria-hidden="true"
                    class="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect width="12" height="8" x="6" y="14" />
                  </svg>
                </TableIconButton>
              </div>
            </td>
          </tr>
          <tr v-if="rows.length === 0">
            <td :colspan="showRanking ? 6 : 5" class="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada murid di kelas ini.
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </section>

    <ReportCardPrintDialog
      v-if="previewStudentId && props.semesterId"
      :semester-id="props.semesterId"
      :student-id="previewStudentId"
      :period="props.period"
      @close="previewStudentId = null"
    />
  </div>
</template>
