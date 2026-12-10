<script setup lang="ts">
import type {
  JobVacancyItem,
  PpdbApplicationItem,
  SchoolProfileItem,
} from '~/types/public-site';

const route = useRoute();
const router = useRouter();
const { tenant } = useTenant();

useHead(() => ({
  title: `Profil Sekolah, PPDB & Loker — ${tenant.value?.name || 'Sekolah'}`,
}));

type TabId = 'ppdb' | 'profile' | 'jobs';

function resolveTab(raw: unknown): TabId {
  if (raw === 'profile' || raw === 'jobs') return raw;
  return 'ppdb';
}

const activeTab = ref<TabId>(resolveTab(route.query.tab));

watch(
  () => route.query.tab,
  (val) => {
    activeTab.value = resolveTab(val);
  },
);

function selectTab(tab: TabId) {
  activeTab.value = tab;
  router.replace({ query: { ...route.query, tab } });
}

const { data: profileRes, refresh: refreshProfile } = await useFetch<{
  profile: SchoolProfileItem;
}>('/api/v1/public-site/profile', { key: 'ps-profile' });

const { data: ppdbRes, refresh: refreshPpdb } = await useFetch<{
  applications: PpdbApplicationItem[];
}>('/api/v1/public-site/ppdb', { key: 'ps-ppdb' });

const { data: jobsRes, refresh: refreshJobs } = await useFetch<{
  jobs: JobVacancyItem[];
}>('/api/v1/public-site/jobs', { key: 'ps-jobs' });

const profile = computed(() => profileRes.value?.profile ?? null);
const applications = computed(() => ppdbRes.value?.applications ?? []);
const jobs = computed(() => jobsRes.value?.jobs ?? []);
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Humas & Publik
        </p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">
          Profil Sekolah, PPDB & Info Lowongan
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Kelola konten halaman publik sekolah, verifikasi pendaftar PPDB, dan info lowongan guru/staff.
        </p>
      </div>
      <NuxtLink to="/school" target="_blank" class="ui-btn-secondary text-xs">
        Buka Halaman Publik (/school) &rarr;
      </NuxtLink>
    </div>

    <div class="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
      <button
        type="button"
        class="rounded-xl px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'ppdb'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        "
        @click="selectTab('ppdb')"
      >
        Pendaftar PPDB ({{ applications.length }})
      </button>
      <button
        type="button"
        class="rounded-xl px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'profile'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        "
        @click="selectTab('profile')"
      >
        Profil & Pengaturan PPDB
      </button>
      <button
        type="button"
        class="rounded-xl px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'jobs'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        "
        @click="selectTab('jobs')"
      >
        Info Lowongan ({{ jobs.length }})
      </button>
    </div>

    <PublicSitePpdbSection
      v-if="activeTab === 'ppdb'"
      :applications="applications"
      @refresh="refreshPpdb"
    />
    <PublicSiteProfileSection
      v-else-if="activeTab === 'profile'"
      :profile="profile"
      @refresh="refreshProfile"
    />
    <PublicSiteJobsSection
      v-else
      :jobs="jobs"
      @refresh="refreshJobs"
    />
  </div>
</template>
