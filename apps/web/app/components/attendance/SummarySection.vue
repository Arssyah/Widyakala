<script setup lang="ts">
import type { SchoolClassItem } from '~/types/academic';
import type { ClassAttendanceSummaryRow } from '~/types/attendance';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  classes: SchoolClassItem[];
}>();

const today = new Date().toISOString().slice(0, 10);
const selectedClassId = ref(props.classes[0]?.id ?? '');
const fromDate = ref(`${today.slice(0, 7)}-01`);
const toDate = ref(today);
const rows = ref<ClassAttendanceSummaryRow[]>([]);
const loading = ref(false);
const errorMessage = ref('');

watch(
  () => props.classes,
  (next) => {
    if (!selectedClassId.value && next.length > 0) {
      selectedClassId.value = next[0]!.id;
    }
  },
  { immediate: true },
);

async function loadSummary(): Promise<void> {
  if (!selectedClassId.value) return;
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ rows: ClassAttendanceSummaryRow[] }>(
      `/api/v1/attendance/summary/${selectedClassId.value}`,
      { query: { from: fromDate.value, to: toDate.value } },
    );
    rows.value = res.rows;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat rekap absensi.');
  } finally {
    loading.value = false;
  }
}

watch([selectedClassId, fromDate, toDate], () => {
  void loadSummary();
});

onMounted(() => {
  void loadSummary();
});
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="grid gap-4 sm:grid-cols-12">
        <div class="sm:col-span-6">
          <label for="sum-class" class="block text-xs font-semibold text-slate-700">Kelas</label>
          <select id="sum-class" v-model="selectedClassId" name="summaryClassId" class="ui-select mt-1">
            <option value="" disabled>Pilih kelas...</option>
            <option v-for="c in props.classes" :key="c.id" :value="c.id">
              {{ c.name }} ({{ c.academicYearName }})
            </option>
          </select>
        </div>
        <div class="sm:col-span-3">
          <label for="sum-from" class="block text-xs font-semibold text-slate-700">Dari Tanggal</label>
          <input id="sum-from" v-model="fromDate" type="date" class="ui-input mt-1 text-xs" />
        </div>
        <div class="sm:col-span-3">
          <label for="sum-to" class="block text-xs font-semibold text-slate-700">Sampai Tanggal</label>
          <input id="sum-to" v-model="toDate" type="date" class="ui-input mt-1 text-xs" />
        </div>
      </div>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>
    </section>

    <div
      v-if="loading"
      class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
    >
      Memuat rekap absensi...
    </div>

    <div
      v-else
      tabindex="0"
      role="region"
      aria-labelledby="summary-att-caption"
      class="ui-table-wrap"
    >
      <table class="ui-table ui-table-responsive">
        <caption id="summary-att-caption" class="visually-hidden">
          Rekap absensi murid per kelas
        </caption>
        <thead>
          <tr>
            <th scope="col">Murid</th>
            <th scope="col" class="text-right">Hadir</th>
            <th scope="col" class="text-right">Sakit</th>
            <th scope="col" class="text-right">Izin</th>
            <th scope="col" class="text-right">Alpa</th>
            <th scope="col" class="text-right">Surat Terlambat</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.studentId">
            <th scope="row">
              <div class="font-semibold text-slate-900">{{ r.fullName }}</div>
              <div class="font-mono text-xs font-normal text-slate-500">{{ r.loginId }}</div>
            </th>
            <td data-label="Hadir" class="tabular-nums text-right font-semibold text-emerald-700">
              {{ r.hadir }}
            </td>
            <td data-label="Sakit" class="tabular-nums text-right font-semibold text-amber-700">
              {{ r.sakit }}
            </td>
            <td data-label="Izin" class="tabular-nums text-right font-semibold text-sky-700">
              {{ r.izin }}
            </td>
            <td data-label="Alpa" class="tabular-nums text-right font-bold text-red-700">
              {{ r.alpa }}
            </td>
            <td data-label="Surat Terlambat" class="tabular-nums text-right text-xs text-slate-600">
              {{ r.overdueExcuses }}
            </td>
          </tr>
          <tr v-if="rows.length === 0">
            <td colspan="6" class="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada data murid untuk direkap.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
