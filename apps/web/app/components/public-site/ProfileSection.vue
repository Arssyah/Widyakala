<script setup lang="ts">
import type { SchoolProfileItem } from '~/types/public-site';

const props = defineProps<{ profile: SchoolProfileItem | null }>();
const emit = defineEmits<{ refresh: [] }>();
const toast = useToast();

const form = reactive({
  tagline: props.profile?.tagline ?? '',
  about: props.profile?.about ?? '',
  vision: props.profile?.vision ?? '',
  mission: props.profile?.mission ?? '',
  address: props.profile?.address ?? '',
  phone: props.profile?.phone ?? '',
  email: props.profile?.email ?? '',
  ppdbOpen: props.profile?.ppdbOpen ?? true,
  ppdbAcademicYear: props.profile?.ppdbAcademicYear ?? '',
  ppdbInfo: props.profile?.ppdbInfo ?? '',
});

watch(
  () => props.profile,
  (p) => {
    if (!p) return;
    form.tagline = p.tagline ?? '';
    form.about = p.about ?? '';
    form.vision = p.vision ?? '';
    form.mission = p.mission ?? '';
    form.address = p.address ?? '';
    form.phone = p.phone ?? '';
    form.email = p.email ?? '';
    form.ppdbOpen = p.ppdbOpen;
    form.ppdbAcademicYear = p.ppdbAcademicYear ?? '';
    form.ppdbInfo = p.ppdbInfo ?? '';
  },
);

const saving = ref(false);
const errorMsg = ref('');

async function saveProfile() {
  errorMsg.value = '';
  saving.value = true;
  try {
    await $fetch('/api/v1/public-site/profile', {
      method: 'PUT',
      body: { ...form },
    });
    toast.success('Profil sekolah dan pengaturan PPDB disimpan.');
    emit('refresh');
  } catch (err: unknown) {
    errorMsg.value =
      (err as { data?: { message?: string | string[] } })?.data?.message?.toString() ||
      'Gagal menyimpan profil sekolah.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form class="ui-card space-y-5 p-5" @submit.prevent="saveProfile">
    <h2 class="text-base font-semibold text-slate-900">Profil Sekolah & Pengaturan PPDB</h2>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="sm:col-span-2">
        <label class="ui-label">Tagline / Slogan</label>
        <input v-model="form.tagline" type="text" class="ui-input">
      </div>
      <div class="sm:col-span-2">
        <label class="ui-label">Tentang Sekolah</label>
        <textarea v-model="form.about" rows="3" class="ui-input" />
      </div>
      <div>
        <label class="ui-label">Visi</label>
        <textarea v-model="form.vision" rows="3" class="ui-input" />
      </div>
      <div>
        <label class="ui-label">Misi</label>
        <textarea v-model="form.mission" rows="3" class="ui-input" />
      </div>
      <div class="sm:col-span-2">
        <label class="ui-label">Alamat</label>
        <input v-model="form.address" type="text" class="ui-input">
      </div>
      <div>
        <label class="ui-label">Telepon</label>
        <input v-model="form.phone" type="text" class="ui-input">
      </div>
      <div>
        <label class="ui-label">Email Publik</label>
        <input v-model="form.email" type="email" class="ui-input">
      </div>
    </div>

    <div class="border-t border-slate-200 pt-4 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <label class="flex items-center gap-2 text-sm font-medium text-slate-800">
          <input v-model="form.ppdbOpen" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-blue-600">
          Buka Pendaftaran PPDB Online
        </label>
        <div class="w-48">
          <input
            v-model="form.ppdbAcademicYear"
            type="text"
            class="ui-input text-xs"
            placeholder="Tahun Ajaran (2026/2027)"
          >
        </div>
      </div>
      <div>
        <label class="ui-label">Informasi / Syarat PPDB</label>
        <textarea v-model="form.ppdbInfo" rows="2" class="ui-input" />
      </div>
    </div>

    <p v-if="errorMsg" class="text-sm text-rose-600">{{ errorMsg }}</p>

    <div class="flex justify-end">
      <button type="submit" class="ui-btn-primary" :disabled="saving">
        {{ saving ? 'Menyimpan...' : 'Simpan Profil' }}
      </button>
    </div>
  </form>
</template>
