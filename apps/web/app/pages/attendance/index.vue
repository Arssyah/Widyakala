<script setup lang="ts">
import type { SchoolClassItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

useHead({ title: 'Absensi Siswa' });

const { user } = useAuth();
const roles = computed(() => user.value?.roles ?? []);
const isStaff = computed(() =>
  roles.value.some((r) => ['admin', 'guru', 'wali_kelas', 'kepala_sekolah'].includes(r)),
);
const canEdit = computed(() =>
  roles.value.some((r) => ['admin', 'guru', 'wali_kelas'].includes(r)),
);

const route = useRoute();
const activeTab = ref<'daily' | 'excuses' | 'summary'>(
  route.query.tab === 'excuses' || route.query.tab === 'summary' || route.query.tab === 'daily'
    ? route.query.tab
    : isStaff.value
      ? 'daily'
      : 'excuses',
);

watch(
  () => route.query.tab,
  (next) => {
    if (next === 'daily' || next === 'excuses' || next === 'summary') {
      activeTab.value = next;
    }
  },
);
const classes = ref<SchoolClassItem[]>([]);
const loadError = ref('');

async function loadClasses(): Promise<void> {
  if (!isStaff.value) return;
  try {
    const res = await $fetch<{ classes: SchoolClassItem[] }>('/api/v1/academic/classes');
    classes.value = res.classes;
  } catch (err) {
    loadError.value = extractApiErrorMessage(err, 'Gagal memuat daftar kelas.');
  }
}

onMounted(() => {
  void loadClasses();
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
          Tahap 2A · Kesiswaan
        </span>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Absensi Siswa & Surat Izin Digital
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Catat kehadiran harian, unggah surat sakit/izin (batas 3 hari sekolah), dan pantau rekap alpa per kelas.
        </p>
      </div>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      {{ loadError }}
    </div>

    <div class="ui-tabs" role="group" aria-label="Bagian modul absensi">
      <button
        v-if="isStaff"
        type="button"
        :aria-pressed="activeTab === 'daily'"
        class="ui-tab"
        @click="activeTab = 'daily'"
      >
        <span>Input Harian</span>
      </button>
      <button
        type="button"
        :aria-pressed="activeTab === 'excuses'"
        class="ui-tab"
        @click="activeTab = 'excuses'"
      >
        <span>Surat Sakit / Izin</span>
      </button>
      <button
        v-if="isStaff"
        type="button"
        :aria-pressed="activeTab === 'summary'"
        class="ui-tab"
        @click="activeTab = 'summary'"
      >
        <span>Rekap Kelas</span>
      </button>
    </div>

    <AttendanceDailyAttendanceSection
      v-if="activeTab === 'daily' && isStaff"
      :classes="classes"
      :can-edit="canEdit"
    />
    <AttendanceExcusesSection
      v-else-if="activeTab === 'excuses'"
      :can-verify="canEdit"
    />
    <AttendanceSummarySection
      v-else-if="isStaff"
      :classes="classes"
    />
  </div>
</template>
