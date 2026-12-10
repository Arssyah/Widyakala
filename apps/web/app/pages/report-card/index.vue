<script setup lang="ts">
import type {
  AcademicYearItem,
  SchoolClassItem,
  SubjectItem,
} from '~/types/academic';
import type { ReportPeriod } from '~/types/report-card';
import { extractApiErrorMessage } from '~/types/auth';

useHead({ title: 'Raport & Penilaian' });

const { user } = useAuth();
const route = useRoute();
const roles = computed(() => user.value?.roles ?? []);
const isAdmin = computed(() => roles.value.includes('admin'));
const canEditGrades = computed(() =>
  roles.value.some((r) => ['admin', 'guru', 'wali_kelas'].includes(r)),
);
const canFinalize = computed(() =>
  roles.value.some((r) => ['admin', 'wali_kelas'].includes(r)),
);

type ReportTab = 'kkm' | 'grades' | 'reports';
function resolveTab(raw: unknown): ReportTab {
  if (raw === 'kkm' || raw === 'grades' || raw === 'reports') return raw;
  return 'kkm';
}

const activeTab = ref<ReportTab>(resolveTab(route.query.tab));
watch(
  () => route.query.tab,
  (next) => {
    if (next !== undefined) {
      activeTab.value = resolveTab(next);
    }
  },
);

const years = ref<AcademicYearItem[]>([]);
const subjects = ref<SubjectItem[]>([]);
const classes = ref<SchoolClassItem[]>([]);
const selectedSemesterId = ref('');
const selectedPeriod = ref<ReportPeriod>('mid');
const loadError = ref('');

const allSemesters = computed(() =>
  years.value.flatMap((y) =>
    y.semesters.map((s) => ({
      id: s.id,
      label: `${y.name} — Semester ${s.name}${s.isActive ? ' (Aktif)' : ''}`,
      isActive: s.isActive,
    })),
  ),
);

async function loadBase(): Promise<void> {
  loadError.value = '';
  try {
    const [yearsRes, subjectsRes, classesRes] = await Promise.all([
      $fetch<{ years: AcademicYearItem[] }>('/api/v1/academic/years'),
      $fetch<{ subjects: SubjectItem[] }>('/api/v1/academic/subjects'),
      $fetch<{ classes: SchoolClassItem[] }>('/api/v1/academic/classes'),
    ]);
    years.value = yearsRes.years;
    subjects.value = subjectsRes.subjects;
    classes.value = classesRes.classes;

    const activeSem = allSemesters.value.find((s) => s.isActive) ?? allSemesters.value[0];
    if (activeSem && !selectedSemesterId.value) {
      selectedSemesterId.value = activeSem.id;
    }
  } catch (err) {
    loadError.value = extractApiErrorMessage(err, 'Gagal memuat data dasar raport.');
  }
}

onMounted(() => {
  void loadBase();
});
</script>

<template>
  <div class="space-y-5">
    <section class="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <span
          class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style="background-color: var(--brand-tint); color: var(--brand-primary)"
        >
          Tahap 2B · Penilaian & Raport
        </span>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Raport Digital & Peringkat
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Atur KKM, input nilai tengah & akhir semester, lihat peringkat kelas/tingkat, finalkan snapshot, dan cetak raport.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div class="min-w-52">
          <label for="rc-sem" class="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Semester
          </label>
          <select id="rc-sem" v-model="selectedSemesterId" name="semesterId" class="ui-select ui-select-sm mt-1">
            <option value="" disabled>Pilih semester...</option>
            <option v-for="s in allSemesters" :key="s.id" :value="s.id">
              {{ s.label }}
            </option>
          </select>
        </div>

        <div class="min-w-44">
          <label for="rc-period" class="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Periode Raport
          </label>
          <select id="rc-period" v-model="selectedPeriod" name="period" class="ui-select ui-select-sm mt-1">
            <option value="mid">Tengah Semester</option>
            <option value="final">Akhir Semester</option>
          </select>
        </div>
      </div>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      {{ loadError }}
    </div>

    <div class="ui-tabs" role="group" aria-label="Bagian modul raport">
      <button
        type="button"
        :aria-pressed="activeTab === 'kkm'"
        class="ui-tab"
        @click="activeTab = 'kkm'"
      >
        <span>KKM & Periode</span>
      </button>
      <button
        type="button"
        :aria-pressed="activeTab === 'grades'"
        class="ui-tab"
        @click="activeTab = 'grades'"
      >
        <span>Input Nilai</span>
      </button>
      <button
        type="button"
        :aria-pressed="activeTab === 'reports'"
        class="ui-tab"
        @click="activeTab = 'reports'"
      >
        <span>Peringkat & Raport</span>
      </button>
    </div>

    <ReportCardKkmAndPeriodSection
      v-if="activeTab === 'kkm'"
      :years="years"
      :subjects="subjects"
      :semester-id="selectedSemesterId"
      :period="selectedPeriod"
      :is-admin="isAdmin"
      :can-edit-kkm="canEditGrades"
    />
    <ReportCardGradeInputSection
      v-else-if="activeTab === 'grades'"
      :classes="classes"
      :semester-id="selectedSemesterId"
      :period="selectedPeriod"
      :can-edit="canEditGrades"
    />
    <ReportCardRankingsAndReportsSection
      v-else
      :classes="classes"
      :semester-id="selectedSemesterId"
      :period="selectedPeriod"
      :can-finalize="canFinalize"
    />
  </div>
</template>
