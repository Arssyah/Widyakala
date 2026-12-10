<script setup lang="ts">
import type { PublicTenantInfo } from '~/composables/useTenant';
import { extractApiErrorMessage } from '~/types/auth';

const { tenant, fetchTenant } = useTenant();
const toast = useToast();

const schoolName = ref(tenant.value.name);
const savingName = ref(false);
const nameError = ref('');

const fileInputRef = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const uploadingLogo = ref(false);
const logoError = ref('');

watch(
  () => tenant.value.name,
  (next) => {
    if (!savingName.value) {
      schoolName.value = next;
    }
  },
);

onBeforeUnmount(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
});

async function saveSchoolName(): Promise<void> {
  nameError.value = '';
  savingName.value = true;
  try {
    await $fetch<PublicTenantInfo>('/api/v1/tenant', {
      method: 'PATCH',
      body: { name: schoolName.value },
    });
    await fetchTenant();
    toast.success('Nama sekolah diperbarui', 'Identitas nama sekolah berhasil disimpan.');
  } catch (err) {
    nameError.value = extractApiErrorMessage(err, 'Gagal memperbarui nama sekolah.');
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
      <h2 class="text-base font-bold text-slate-900">Nama Sekolah</h2>
      <p class="mt-1 text-xs text-slate-500">
        Nama ini tampil di halaman login, bilah navigasi, dan judul tab browser.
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
            placeholder="Contoh: SD Negeri 01 Nusantara"
            class="ui-input mt-1.5"
          />
        </div>

        <button
          type="submit"
          :disabled="savingName || !schoolName.trim()"
          class="ui-btn ui-btn-primary"
        >
          {{ savingName ? 'Menyimpan...' : 'Simpan Nama Sekolah' }}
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
