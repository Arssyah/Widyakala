<script setup lang="ts">
import type { AcademicYearItem, SubjectItem } from '~/types/academic';
import type { ReportPeriod, SubjectKkmItem } from '~/types/report-card';
import { extractApiErrorMessage } from '~/types/auth';
import { resolveSchoolLevelMeta } from '~/utils/school-levels';

const props = defineProps<{
  years: AcademicYearItem[];
  subjects: SubjectItem[];
  semesterId: string;
  period: ReportPeriod;
  isAdmin: boolean;
  canEditKkm: boolean;
}>();

const { tenant } = useTenant();
const levelMeta = computed(() => resolveSchoolLevelMeta(tenant.value.levelCode));

const selectedYearId = ref(
  props.years.find((y) => y.isActive)?.id ?? props.years[0]?.id ?? '',
);
const subjectId = ref(props.subjects[0]?.id ?? '');
const gradeNumber = ref(levelMeta.value.defaultGrade);
const kkmValue = ref(75);
const items = ref<SubjectKkmItem[]>([]);
const isLocked = ref(false);
const saving = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

watch(
  () => props.years,
  (next) => {
    if (!selectedYearId.value && next.length > 0) {
      selectedYearId.value = next.find((y) => y.isActive)?.id ?? next[0]!.id;
    }
  },
  { immediate: true },
);

watch(
  () => props.subjects,
  (next) => {
    if (!subjectId.value && next.length > 0) {
      subjectId.value = next[0]!.id;
    }
  },
  { immediate: true },
);

async function loadKkm(): Promise<void> {
  if (!selectedYearId.value) return;
  try {
    const res = await $fetch<{ items: SubjectKkmItem[] }>('/api/v1/report-card/kkm', {
      query: { academicYearId: selectedYearId.value },
    });
    items.value = res.items;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat daftar KKM.');
  }
}

async function loadLock(): Promise<void> {
  if (!props.semesterId) return;
  try {
    const res = await $fetch<{ isLocked: boolean }>('/api/v1/report-card/period-lock', {
      query: { semesterId: props.semesterId, period: props.period },
    });
    isLocked.value = res.isLocked;
  } catch {
    // Ignore if semester not ready yet.
  }
}

watch(selectedYearId, () => {
  void loadKkm();
});
watch([() => props.semesterId, () => props.period], () => {
  void loadLock();
});

onMounted(() => {
  void loadKkm();
  void loadLock();
});

async function saveKkm(): Promise<void> {
  if (!selectedYearId.value || !subjectId.value) return;
  saving.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    await $fetch('/api/v1/report-card/kkm', {
      method: 'PUT',
      body: {
        academicYearId: selectedYearId.value,
        subjectId: subjectId.value,
        gradeNumber: gradeNumber.value,
        kkm: kkmValue.value,
      },
    });
    successMessage.value = 'KKM berhasil disimpan.';
    await loadKkm();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan KKM.');
  } finally {
    saving.value = false;
  }
}

async function toggleLock(): Promise<void> {
  if (!props.semesterId || !props.isAdmin) return;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ isLocked: boolean }>('/api/v1/report-card/period-lock', {
      method: 'PUT',
      body: {
        semesterId: props.semesterId,
        period: props.period,
        isLocked: !isLocked.value,
      },
    });
    isLocked.value = res.isLocked;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mengubah kunci periode.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section class="space-y-5 lg:col-span-4">
      <div
        v-if="props.canEditKkm"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 class="text-base font-bold text-slate-900">Atur KKM Mata Pelajaran</h2>
        <p class="mt-1 text-xs text-slate-500">
          KKM wajib diatur per mapel & tingkat sebelum guru dapat menginput nilai.
        </p>

        <div
          v-if="errorMessage"
          role="alert"
          class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          {{ errorMessage }}
        </div>
        <div
          v-if="successMessage"
          role="status"
          class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
        >
          {{ successMessage }}
        </div>

        <form class="mt-4 space-y-3.5" @submit.prevent="saveKkm">
          <div>
            <label for="kkm-year" class="block text-xs font-semibold text-slate-700">
              Tahun Ajaran
            </label>
            <UiSelect id="kkm-year" v-model="selectedYearId" name="yearId" class="mt-1">
              <option v-for="y in props.years" :key="y.id" :value="y.id">
                {{ y.name }} {{ y.isActive ? '(Aktif)' : '' }}
              </option>
            </UiSelect>
          </div>

          <div>
            <label for="kkm-subj" class="block text-xs font-semibold text-slate-700">
              Mata Pelajaran Master
            </label>
            <UiSelect id="kkm-subj" v-model="subjectId" name="subjectId" class="mt-1">
              <option v-for="s in props.subjects" :key="s.id" :value="s.id">
                {{ s.code }} — {{ s.name }}
              </option>
            </UiSelect>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="kkm-grade" class="block text-xs font-semibold text-slate-700">
                Tingkat Kelas
              </label>
              <input
                id="kkm-grade"
                v-model.number="gradeNumber"
                type="number"
                min="1"
                max="12"
                required
                class="ui-input tabular-nums mt-1"
              />
            </div>
            <div>
              <label for="kkm-val" class="block text-xs font-semibold text-slate-700">
                Nilai KKM (0–100)
              </label>
              <input
                id="kkm-val"
                v-model.number="kkmValue"
                type="number"
                min="0"
                max="100"
                step="0.5"
                required
                class="ui-input tabular-nums mt-1"
              />
            </div>
          </div>

          <button type="submit" :disabled="saving" class="ui-btn ui-btn-primary w-full">
            {{ saving ? 'Menyimpan...' : 'Simpan KKM' }}
          </button>
        </form>
      </div>

      <div
        v-if="props.isAdmin && props.semesterId"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h3 class="text-sm font-bold text-slate-900">Kunci Periode Input Nilai</h3>
        <p class="mt-1 text-xs text-slate-500">
          Periode saat ini:
          <strong>{{ props.period === 'mid' ? 'Tengah Semester' : 'Akhir Semester' }}</strong> —
          <span :class="isLocked ? 'font-semibold text-red-700' : 'font-semibold text-emerald-700'">
            {{ isLocked ? 'Terkunci' : 'Terbuka' }}
          </span>
        </p>
        <button
          type="button"
          class="ui-btn ui-btn-secondary mt-3 w-full"
          @click="toggleLock"
        >
          {{ isLocked ? 'Buka Input Nilai' : 'Kunci Input Nilai' }}
        </button>
      </div>
    </section>

    <section class="lg:col-span-8">
      <div tabindex="0" role="region" aria-labelledby="kkm-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="kkm-table-caption" class="visually-hidden">
            Daftar KKM mata pelajaran per tingkat
          </caption>
          <thead>
            <tr>
              <th scope="col">Tingkat</th>
              <th scope="col">Kode</th>
              <th scope="col">Mata Pelajaran</th>
              <th scope="col" class="text-right">KKM</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.id">
              <th scope="row">Kelas {{ item.gradeNumber }}</th>
              <td data-label="Kode" class="font-mono text-xs text-slate-700">
                {{ item.subjectCode }}
              </td>
              <td data-label="Mapel" class="font-medium text-slate-900">
                {{ item.subjectName }}
              </td>
              <td data-label="KKM" class="tabular-nums text-right font-bold text-slate-900">
                {{ item.kkm }}
              </td>
            </tr>
            <tr v-if="items.length === 0">
              <td colspan="4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada KKM diatur untuk tahun ajaran ini.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
