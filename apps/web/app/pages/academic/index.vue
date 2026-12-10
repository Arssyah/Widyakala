<script setup lang="ts">
import type {
  AcademicYearItem,
  GuardianDirectoryItem,
  SchoolClassItem,
  StudentDirectoryItem,
  SubjectItem,
  TeacherDirectoryItem,
  TeacherOption,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

useHead({ title: 'Data Induk Akademik' });

const { user } = useAuth();
const route = useRoute();
const canEdit = computed(() => (user.value?.roles ?? []).includes('admin'));

type AcademicTab =
  | 'years'
  | 'subjects'
  | 'classes'
  | 'students'
  | 'teachers'
  | 'guardians'
  | 'imports';

const VALID_TABS: readonly AcademicTab[] = [
  'years',
  'subjects',
  'classes',
  'students',
  'teachers',
  'guardians',
  'imports',
];

function resolveTab(raw: unknown): AcademicTab {
  if (typeof raw === 'string' && VALID_TABS.includes(raw as AcademicTab)) {
    return raw as AcademicTab;
  }
  return 'years';
}

const activeTab = ref<AcademicTab>(resolveTab(route.query.tab));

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
const teachers = ref<TeacherOption[]>([]);
const students = ref<StudentDirectoryItem[]>([]);
const teachersDirectory = ref<TeacherDirectoryItem[]>([]);
const guardians = ref<GuardianDirectoryItem[]>([]);
const loading = ref(true);
const loadError = ref('');

const activeYear = computed(() => years.value.find((y) => y.isActive) ?? null);
const activeSemester = computed(
  () => activeYear.value?.semesters.find((s) => s.isActive) ?? null,
);

async function loadAll(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    const [
      yearsRes,
      subjectsRes,
      classesRes,
      teachersRes,
      studentsRes,
      teachersDirRes,
      guardiansRes,
    ] = await Promise.all([
      $fetch<{ years: AcademicYearItem[] }>('/api/v1/academic/years'),
      $fetch<{ subjects: SubjectItem[] }>('/api/v1/academic/subjects'),
      $fetch<{ classes: SchoolClassItem[] }>('/api/v1/academic/classes'),
      $fetch<{ teachers: TeacherOption[] }>('/api/v1/academic/teachers'),
      $fetch<{ students: StudentDirectoryItem[] }>('/api/v1/academic/students'),
      $fetch<{ teachers: TeacherDirectoryItem[] }>(
        '/api/v1/academic/teachers-directory',
      ),
      $fetch<{ guardians: GuardianDirectoryItem[] }>('/api/v1/academic/guardians'),
    ]);
    years.value = yearsRes.years;
    subjects.value = subjectsRes.subjects;
    classes.value = classesRes.classes;
    teachers.value = teachersRes.teachers;
    students.value = studentsRes.students;
    teachersDirectory.value = teachersDirRes.teachers;
    guardians.value = guardiansRes.guardians;
  } catch (err) {
    loadError.value = extractApiErrorMessage(
      err,
      'Anda tidak memiliki akses ke modul Data Induk.',
    );
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadAll();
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
          Tahap 1 · Data Induk Sekolah
        </span>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Data Induk Akademik
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Kelola tahun ajaran, semester, mata pelajaran, rombongan belajar, murid, guru, dan wali murid.
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Periode Aktif
        </p>
        <p class="mt-0.5 text-sm font-bold text-slate-900">
          <template v-if="activeYear">
            {{ activeYear.name }} · {{ activeSemester ? `Semester ${activeSemester.name}` : 'Belum ada semester aktif' }}
          </template>
          <template v-else>Belum ditetapkan</template>
        </p>
      </div>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      <p class="font-semibold">{{ loadError }}</p>
      <NuxtLink to="/" class="mt-3 inline-block text-xs font-semibold underline">
        Kembali ke Portal Aplikasi
      </NuxtLink>
    </div>

    <template v-else>
      <div class="ui-tabs" role="group" aria-label="Bagian data induk akademik">
        <button
          type="button"
          :aria-pressed="activeTab === 'years'"
          class="ui-tab"
          @click="activeTab = 'years'"
        >
          <span>Tahun Ajaran & Semester</span>
          <span class="ui-tab-count">{{ years.length }}</span>
        </button>
        <button
          type="button"
          :aria-pressed="activeTab === 'subjects'"
          class="ui-tab"
          @click="activeTab = 'subjects'"
        >
          <span>Mata Pelajaran Master</span>
          <span class="ui-tab-count">{{ subjects.length }}</span>
        </button>
        <button
          type="button"
          :aria-pressed="activeTab === 'classes'"
          class="ui-tab"
          @click="activeTab = 'classes'"
        >
          <span>Kelas / Rombel</span>
          <span class="ui-tab-count">{{ classes.length }}</span>
        </button>
        <button
          type="button"
          :aria-pressed="activeTab === 'students'"
          class="ui-tab"
          @click="activeTab = 'students'"
        >
          <span>Murid</span>
          <span class="ui-tab-count">{{ students.length }}</span>
        </button>
        <button
          type="button"
          :aria-pressed="activeTab === 'teachers'"
          class="ui-tab"
          @click="activeTab = 'teachers'"
        >
          <span>Guru</span>
          <span class="ui-tab-count">{{ teachersDirectory.length }}</span>
        </button>
        <button
          type="button"
          :aria-pressed="activeTab === 'guardians'"
          class="ui-tab"
          @click="activeTab = 'guardians'"
        >
          <span>Wali Murid</span>
          <span class="ui-tab-count">{{ guardians.length }}</span>
        </button>
        <button
          v-if="canEdit"
          type="button"
          :aria-pressed="activeTab === 'imports'"
          class="ui-tab"
          @click="activeTab = 'imports'"
        >
          <span>Impor CSV</span>
        </button>
      </div>

      <div
        v-if="loading"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
      >
        Memuat data akademik...
      </div>

      <AcademicAcademicYearsSection
        v-else-if="activeTab === 'years'"
        :years="years"
        :can-edit="canEdit"
        @changed="loadAll"
      />
      <AcademicSubjectsSection
        v-else-if="activeTab === 'subjects'"
        :subjects="subjects"
        :can-edit="canEdit"
        @changed="loadAll"
      />
      <AcademicClassesSection
        v-else-if="activeTab === 'classes'"
        :years="years"
        :classes="classes"
        :subjects="subjects"
        :teachers="teachers"
        :students="students"
        :can-edit="canEdit"
        @changed="loadAll"
      />
      <AcademicStudentsSection
        v-else-if="activeTab === 'students'"
        :students="students"
        :classes="classes"
        :can-edit="canEdit"
        @changed="loadAll"
      />
      <AcademicTeachersSection
        v-else-if="activeTab === 'teachers'"
        :teachers="teachersDirectory"
        :can-edit="canEdit"
        @changed="loadAll"
      />
      <AcademicGuardiansSection
        v-else-if="activeTab === 'guardians'"
        :guardians="guardians"
        :students="students"
        :can-edit="canEdit"
        @changed="loadAll"
      />
      <AcademicImportsSection
        v-else
        @changed="loadAll"
      />
    </template>
  </div>
</template>
