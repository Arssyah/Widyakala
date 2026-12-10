<script setup lang="ts">
import type {
  DocumentArchiveItem,
  LetterItem,
  LetterTemplateItem,
} from '~/types/correspondence';

const route = useRoute();
const router = useRouter();
const { user } = useAuth();
const { tenant } = useTenant();

useHead(() => ({
  title: `Persuratan & Arsip — ${tenant.value?.name || 'Sekolah'}`,
}));

type TabId = 'letters' | 'templates' | 'archives';

function resolveTab(raw: unknown): TabId {
  if (raw === 'templates' || raw === 'archives') return raw;
  return 'letters';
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

const roles = computed(() => user.value?.roles ?? []);
const isAdmin = computed(() => roles.value.includes('admin'));
const canCreate = computed(() =>
  roles.value.some((r) => ['admin', 'staff', 'kepala_sekolah'].includes(r)),
);
const canApprove = computed(() =>
  roles.value.some((r) => ['admin', 'kepala_sekolah'].includes(r)),
);

const { data: templatesRes, refresh: refreshTemplates } = await useFetch<{
  templates: LetterTemplateItem[];
}>('/api/v1/correspondence/templates', { key: 'corr-templates' });

const { data: lettersRes, refresh: refreshLetters } = await useFetch<{
  letters: LetterItem[];
}>('/api/v1/correspondence/letters', { key: 'corr-letters' });

const { data: archivesRes, refresh: refreshArchives } = await useFetch<{
  archives: DocumentArchiveItem[];
}>('/api/v1/correspondence/archives', { key: 'corr-archives' });

const templates = computed(() => templatesRes.value?.templates ?? []);
const letters = computed(() => lettersRes.value?.letters ?? []);
const archives = computed(() => archivesRes.value?.archives ?? []);

const pendingCount = computed(
  () => letters.value.filter((l) => l.status === 'pending_approval').length,
);

async function refreshAll() {
  await Promise.all([refreshTemplates(), refreshLetters(), refreshArchives()]);
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4 print:hidden">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Tata Usaha
        </p>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">
          Persuratan & Arsip 10 Tahun
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Kelola template surat resmi, alur persetujuan Kepala Sekolah, dan arsip
          dokumen jangka panjang.
        </p>
      </div>
      <div class="flex gap-3 text-center">
        <div class="ui-card px-4 py-2.5">
          <p class="text-lg font-bold text-slate-900">{{ letters.length }}</p>
          <p class="text-[11px] text-slate-500">Total Surat</p>
        </div>
        <div class="ui-card px-4 py-2.5">
          <p class="text-lg font-bold text-amber-600">{{ pendingCount }}</p>
          <p class="text-[11px] text-slate-500">Menunggu Kepsek</p>
        </div>
        <div class="ui-card px-4 py-2.5">
          <p class="text-lg font-bold text-blue-600">{{ archives.length }}</p>
          <p class="text-[11px] text-slate-500">Arsip 10 Th</p>
        </div>
      </div>
    </div>

    <div class="flex flex-wrap gap-2 border-b border-slate-200 pb-3 print:hidden">
      <button
        type="button"
        class="rounded-xl px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'letters'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        "
        @click="selectTab('letters')"
      >
        Surat & Persetujuan ({{ letters.length }})
      </button>
      <button
        type="button"
        class="rounded-xl px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'templates'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        "
        @click="selectTab('templates')"
      >
        Template Surat ({{ templates.length }})
      </button>
      <button
        type="button"
        class="rounded-xl px-4 py-2 text-sm font-medium transition"
        :class="
          activeTab === 'archives'
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        "
        @click="selectTab('archives')"
      >
        Arsip Dokumen ({{ archives.length }})
      </button>
    </div>

    <CorrespondenceLettersSection
      v-if="activeTab === 'letters'"
      :letters="letters"
      :templates="templates"
      :can-create="canCreate"
      :can-approve="canApprove"
      @refresh="refreshAll"
    />
    <CorrespondenceTemplatesSection
      v-else-if="activeTab === 'templates'"
      :templates="templates"
      :can-manage="canCreate"
      @refresh="refreshTemplates"
    />
    <CorrespondenceArchivesSection
      v-else
      :archives="archives"
      :letters="letters"
      :can-upload="canCreate"
      :is-admin="isAdmin"
      @refresh="refreshAll"
    />
  </div>
</template>
