<script setup lang="ts">
import type { SchoolClassItem } from '~/types/academic';
import type {
  AttendanceStatus,
  ClassDailyAttendanceRow,
} from '~/types/attendance';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  classes: SchoolClassItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  saved: [];
}>();

const selectedClassId = ref(props.classes[0]?.id ?? '');
const selectedDate = ref(new Date().toISOString().slice(0, 10));
const rows = ref<ClassDailyAttendanceRow[]>([]);
const draftStatus = ref<Record<string, AttendanceStatus>>({});
const draftNote = ref<Record<string, string>>({});
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const STATUS_OPTIONS: Array<{
  value: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  { value: 'hadir', label: 'Hadir', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'sakit', label: 'Sakit', activeClass: 'bg-amber-500 text-white border-amber-500' },
  { value: 'izin', label: 'Izin', activeClass: 'bg-sky-600 text-white border-sky-600' },
  { value: 'alpa', label: 'Alpa', activeClass: 'bg-red-600 text-white border-red-600' },
];

watch(
  () => props.classes,
  (next) => {
    if (!selectedClassId.value && next.length > 0) {
      selectedClassId.value = next[0]!.id;
    }
  },
  { immediate: true },
);

async function loadDaily(): Promise<void> {
  if (!selectedClassId.value) return;
  loading.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const res = await $fetch<{ date: string; rows: ClassDailyAttendanceRow[] }>(
      `/api/v1/attendance/class/${selectedClassId.value}`,
      { query: { date: selectedDate.value } },
    );
    rows.value = res.rows;
    const nextStatus: Record<string, AttendanceStatus> = {};
    const nextNote: Record<string, string> = {};
    for (const r of res.rows) {
      nextStatus[r.studentId] = r.status ?? 'hadir';
      nextNote[r.studentId] = r.note ?? '';
    }
    draftStatus.value = nextStatus;
    draftNote.value = nextNote;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat absensi kelas.');
  } finally {
    loading.value = false;
  }
}

watch([selectedClassId, selectedDate], () => {
  void loadDaily();
});

onMounted(() => {
  void loadDaily();
});

function markAllPresent(): void {
  const next: Record<string, AttendanceStatus> = {};
  for (const r of rows.value) {
    next[r.studentId] = 'hadir';
  }
  draftStatus.value = next;
}

async function saveDaily(): Promise<void> {
  if (!selectedClassId.value || rows.value.length === 0) return;
  saving.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const entries = rows.value.map((r) => ({
      studentId: r.studentId,
      status: draftStatus.value[r.studentId] ?? 'hadir',
      note: draftNote.value[r.studentId] || undefined,
    }));
    const res = await $fetch<{ savedCount: number }>('/api/v1/attendance/class', {
      method: 'PUT',
      body: {
        classId: selectedClassId.value,
        date: selectedDate.value,
        entries,
      },
    });
    successMessage.value = `Absensi tersimpan untuk ${res.savedCount} murid.`;
    await loadDaily();
    emit('saved');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan absensi.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="grid gap-4 sm:grid-cols-12">
        <div class="sm:col-span-5">
          <label for="att-class" class="block text-xs font-semibold text-slate-700">
            Pilih Kelas
          </label>
          <select id="att-class" v-model="selectedClassId" name="classId" class="ui-select mt-1">
            <option value="" disabled>Pilih kelas...</option>
            <option v-for="c in props.classes" :key="c.id" :value="c.id">
              {{ c.name }} ({{ c.academicYearName }})
            </option>
          </select>
        </div>

        <div class="sm:col-span-3">
          <label for="att-date" class="block text-xs font-semibold text-slate-700">
            Tanggal
          </label>
          <input id="att-date" v-model="selectedDate" type="date" class="ui-input mt-1 text-xs" />
        </div>

        <div class="flex flex-wrap items-end justify-end gap-2 sm:col-span-4">
          <button
            v-if="props.canEdit && rows.length > 0"
            type="button"
            class="ui-btn ui-btn-secondary ui-btn-sm"
            @click="markAllPresent"
          >
            Semua Hadir
          </button>
          <button
            v-if="props.canEdit && rows.length > 0"
            type="button"
            :disabled="saving"
            class="ui-btn ui-btn-primary ui-btn-sm"
            @click="saveDaily"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan Absensi' }}
          </button>
        </div>
      </div>

      <p class="mt-3 text-xs text-slate-500">
        Status <strong>Sakit</strong> atau <strong>Izin</strong> otomatis menghitung batas unggah surat <strong>3 hari sekolah (Senin–Jumat)</strong> sejak hari pertama tidak hadir.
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
      Memuat daftar murid...
    </div>

    <div
      v-else
      tabindex="0"
      role="region"
      aria-labelledby="daily-att-caption"
      class="ui-table-wrap"
    >
      <table class="ui-table ui-table-responsive">
        <caption id="daily-att-caption" class="visually-hidden">
          Daftar absensi harian kelas
        </caption>
        <thead>
          <tr>
            <th scope="col">Murid</th>
            <th scope="col">Status Kehadiran</th>
            <th scope="col">Batas Surat</th>
            <th scope="col">Catatan</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.studentId">
            <th scope="row">
              <div class="font-semibold text-slate-900">{{ r.fullName }}</div>
              <div class="font-mono text-xs font-normal text-slate-500">{{ r.loginId }}</div>
            </th>
            <td data-label="Status">
              <div class="inline-flex flex-wrap gap-1.5" role="group" :aria-label="`Status ${r.fullName}`">
                <button
                  v-for="opt in STATUS_OPTIONS"
                  :key="opt.value"
                  type="button"
                  :disabled="!props.canEdit"
                  :aria-pressed="draftStatus[r.studentId] === opt.value"
                  class="min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
                  :class="
                    draftStatus[r.studentId] === opt.value
                      ? opt.activeClass
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  "
                  @click="draftStatus[r.studentId] = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </td>
            <td data-label="Batas Surat" class="text-xs">
              <template v-if="r.excuseDueOn">
                <span class="font-mono font-semibold text-slate-800">{{ r.excuseDueOn }}</span>
                <span class="ml-1 text-slate-500">({{ r.excuseStatus ?? 'none' }})</span>
              </template>
              <span v-else class="text-slate-400">—</span>
            </td>
            <td data-label="Catatan">
              <input
                v-model="draftNote[r.studentId]"
                type="text"
                :disabled="!props.canEdit"
                :aria-label="`Catatan untuk ${r.fullName}`"
                placeholder="Catatan singkat (opsional)"
                class="ui-input min-h-8 py-1 text-xs"
              />
            </td>
          </tr>
          <tr v-if="rows.length === 0">
            <td colspan="4" class="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada murid aktif di kelas ini. Tambahkan murid pada modul Data Induk.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
