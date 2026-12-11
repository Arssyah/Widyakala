<script setup lang="ts">
import type { PublicTenantInfo } from '~/composables/useTenant';
import { extractApiErrorMessage } from '~/types/auth';
import { SCHOOL_LEVEL_PRESETS } from '~/utils/school-levels';

const { tenant, fetchTenant } = useTenant();
const toast = useToast();

const schoolName = ref(tenant.value.name);
const selectedPreset = ref(
  SCHOOL_LEVEL_PRESETS.some(
    (p) => p.code.toUpperCase() === (tenant.value.levelCode || '').toUpperCase(),
  )
    ? tenant.value.levelCode
    : 'CUSTOM',
);
const customLevelCode = ref(tenant.value.levelCode || 'SD');
const savingName = ref(false);
const nameError = ref('');

const fileInputRef = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const uploadingLogo = ref(false);
const logoError = ref('');

watch(
  () => [tenant.value.name, tenant.value.levelCode] as const,
  ([nextName, nextLevel]) => {
    if (!savingName.value) {
      schoolName.value = nextName;
      const matched = SCHOOL_LEVEL_PRESETS.find(
        (p) => p.code.toUpperCase() === (nextLevel || '').toUpperCase(),
      );
      selectedPreset.value = matched ? matched.code : 'CUSTOM';
      customLevelCode.value = nextLevel || 'SD';
    }
  },
);

const effectiveLevelCode = computed(() =>
  selectedPreset.value === 'CUSTOM'
    ? customLevelCode.value.trim().toUpperCase()
    : selectedPreset.value.toUpperCase(),
);

onBeforeUnmount(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
});

async function saveSchoolName(): Promise<void> {
  nameError.value = '';
  if (!effectiveLevelCode.value) {
    nameError.value = 'Kode jenjang sekolah wajib diisi.';
    return;
  }
  savingName.value = true;
  try {
    await $fetch<PublicTenantInfo>('/api/v1/tenant', {
      method: 'PATCH',
      body: {
        name: schoolName.value,
        levelCode: effectiveLevelCode.value,
      },
    });
    await fetchTenant();
    toast.success(
      'Identitas sekolah diperbarui',
      `Nama dan jenjang (${effectiveLevelCode.value}) berhasil disimpan.`,
    );
  } catch (err) {
    nameError.value = extractApiErrorMessage(err, 'Gagal memperbarui identitas sekolah.');
  } finally {
    savingName.value = false;
  }
}

function handleFileChange(event: Event): void {
  logoError.value = '';
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;

  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }

  if (!file) {
    selectedFile.value = null;
    return;
  }

  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    logoError.value = 'Format logo harus PNG, JPG, WebP, atau SVG.';
    selectedFile.value = null;
    input.value = '';
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    logoError.value = 'Ukuran file logo maksimal 2 MB.';
    selectedFile.value = null;
    input.value = '';
    return;
  }

  selectedFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
}

async function uploadLogo(): Promise<void> {
  if (!selectedFile.value) return;
  logoError.value = '';
  uploadingLogo.value = true;
  try {
    const formData = new FormData();
    formData.append('file', selectedFile.value);
    await $fetch<PublicTenantInfo>('/api/v1/tenant/logo', {
      method: 'POST',
      body: formData,
    });
    await fetchTenant();
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value);
      previewUrl.value = null;
    }
    selectedFile.value = null;
    if (fileInputRef.value) {
      fileInputRef.value.value = '';
    }
    toast.success('Logo sekolah diperbarui', 'Logo baru berhasil diunggah dan diterapkan.');
  } catch (err) {
    logoError.value = extractApiErrorMessage(err, 'Gagal mengunggah logo sekolah.');
  } finally {
    uploadingLogo.value = false;
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
      <h2 class="text-base font-bold text-slate-900">Nama & Jenjang Sekolah</h2>
      <p class="mt-1 text-xs text-slate-500">
        Nama dan jenjang ini tampil di halaman login, bilah navigasi, halaman publik, dan bawaan data akademik.
      </p>

      <div
        v-if="nameError"
        role="alert"
        class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        {{ nameError }}
      </div>

      <form class="mt-4 space-y-4" @submit.prevent="saveSchoolName">
        <div>
          <label for="school-name-input" class="block text-xs font-semibold text-slate-700">
            Nama Resmi Sekolah
          </label>
          <input
            id="school-name-input"
            v-model.trim="schoolName"
            type="text"
            maxlength="120"
            required
            placeholder="Contoh: Sekolah Nusantara"
            class="ui-input mt-1.5"
          />
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label for="school-level-select" class="block text-xs font-semibold text-slate-700">
              Jenjang Pendidikan
            </label>
            <UiSelect
              id="school-level-select"
              v-model="selectedPreset"
              class="mt-1.5"
            >
              <option v-for="p in SCHOOL_LEVEL_PRESETS" :key="p.code" :value="p.code">
                {{ p.label }}
              </option>
              <option value="CUSTOM">Lainnya (Tulis Sendiri)</option>
            </UiSelect>
          </div>

          <div v-if="selectedPreset === 'CUSTOM'">
            <label for="school-level-custom" class="block text-xs font-semibold text-slate-700">
              Kode Jenjang Kustom
            </label>
            <input
              id="school-level-custom"
              v-model.trim="customLevelCode"
              type="text"
              maxlength="16"
              required
              placeholder="Contoh: SDIT / PESANTREN"
              class="ui-input mt-1.5 uppercase"
            />
          </div>
        </div>

        <button
          type="submit"
          :disabled="savingName || !schoolName.trim() || !effectiveLevelCode"
          class="ui-btn ui-btn-primary"
        >
          {{ savingName ? 'Menyimpan...' : 'Simpan Identitas Sekolah' }}
        </button>
      </form>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
      <h2 class="text-base font-bold text-slate-900">Logo Sekolah</h2>
      <p class="mt-1 text-xs text-slate-500">
        Format PNG, JPG, WebP, atau SVG (maksimal 2 MB). Disarankan rasio 1:1.
      </p>

      <div
        v-if="logoError"
        role="alert"
        class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        {{ logoError }}
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-5">
        <div
          class="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-2.5 shadow-xs"
        >
          <img
            v-if="previewUrl || tenant.logoUrl"
            :src="previewUrl || tenant.logoUrl || ''"
            :alt="`Pratinjau logo ${tenant.name}`"
            class="h-full w-full object-contain"
          />
          <span v-else class="text-xs font-semibold text-slate-400">Tanpa logo</span>
        </div>

        <div class="flex-1 space-y-3">
          <div>
            <label for="school-logo-input" class="block text-xs font-semibold text-slate-700">
              Pilih File Logo Baru
            </label>
            <input
              id="school-logo-input"
              ref="fileInputRef"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              class="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-50"
              @change="handleFileChange"
            />
          </div>

          <button
            type="button"
            :disabled="!selectedFile || uploadingLogo"
            class="ui-btn ui-btn-primary"
            @click="uploadLogo"
          >
            {{ uploadingLogo ? 'Mengunggah...' : 'Unggah Logo Baru' }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
