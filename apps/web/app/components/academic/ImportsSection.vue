<script setup lang="ts">
import type {
  ImportBatchItem,
  ImportEntityType,
  ImportPreviewResult,
  ImportedCredentialItem,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const emit = defineEmits<{
  changed: [];
}>();

const entityType = ref<ImportEntityType>('students');
const selectedFile = ref<File | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const preview = ref<ImportPreviewResult | null>(null);
const credentials = ref<ImportedCredentialItem[]>([]);
const batches = ref<ImportBatchItem[]>([]);
const loadingPreview = ref(false);
const committing = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const ENTITY_LABELS: Record<ImportEntityType, string> = {
  students: 'Murid',
  teachers: 'Guru',
  guardians: 'Wali Murid',
};

const templateUrl = computed(
  () => `/api/v1/academic/imports/templates/${entityType.value}`,
);

async function loadBatches(): Promise<void> {
  try {
    const res = await $fetch<{ batches: ImportBatchItem[] }>(
      '/api/v1/academic/imports/batches',
    );
    batches.value = res.batches;
  } catch {
    // Keep empty history if fetch fails.
  }
}

onMounted(() => {
  void loadBatches();
});

watch(entityType, () => {
  preview.value = null;
  errorMessage.value = '';
  successMessage.value = '';
});

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
  preview.value = null;
  errorMessage.value = '';
  successMessage.value = '';
}

async function runPreview(): Promise<void> {
  if (!selectedFile.value) return;
  loadingPreview.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const form = new FormData();
    form.append('file', selectedFile.value);
    preview.value = await $fetch<ImportPreviewResult>(
      `/api/v1/academic/imports/preview/${entityType.value}`,
      { method: 'POST', body: form },
    );
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal membaca file CSV.');
  } finally {
    loadingPreview.value = false;
  }
}

async function commitImport(): Promise<void> {
  if (!selectedFile.value || !preview.value || preview.value.validCount === 0) return;
  committing.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  try {
    const form = new FormData();
    form.append('file', selectedFile.value);
    const res = await $fetch<{
      batch: ImportBatchItem;
      credentials: ImportedCredentialItem[];
    }>(`/api/v1/academic/imports/commit/${entityType.value}`, {
      method: 'POST',
      body: form,
    });
    credentials.value = res.credentials;
    successMessage.value = `Impor selesai: ${res.batch.createdRows} dibuat, ${res.batch.skippedRows} dilewati, ${res.batch.failedRows} gagal.`;
    preview.value = null;
    selectedFile.value = null;
    if (fileInputRef.value) {
      fileInputRef.value.value = '';
    }
    await loadBatches();
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menyimpan data CSV.');
  } finally {
    committing.value = false;
  }
}

function downloadCredentialsCsv(): void {
  if (credentials.value.length === 0) return;
  const header = 'id_login,nama_lengkap,password_sementara,jenis';
  const rows = credentials.value.map((c) => {
    const safeName = `"${c.fullName.replaceAll('"', '""')}"`;
    return `${c.loginId},${safeName},${c.temporaryPassword},${c.entityType}`;
  });
  const blob = new Blob([[header, ...rows].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kredensial-impor-${entityType.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <div class="space-y-6">
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">Impor Massal CSV Data Induk</h2>
          <p class="mt-1 text-xs text-slate-500">
            Unduh template CSV, pratinjau validasi per baris, lalu simpan. Baris dengan ID/NIS yang sudah terdaftar otomatis dilewati.
          </p>
        </div>
        <a :href="templateUrl" download class="ui-btn ui-btn-secondary ui-btn-sm">
          Unduh Template {{ ENTITY_LABELS[entityType] }} (.csv)
        </a>
      </div>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>
      <div
        v-if="successMessage"
        role="status"
        class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
      >
        {{ successMessage }}
      </div>

      <div class="mt-4 grid gap-4 sm:grid-cols-12">
        <div class="sm:col-span-4">
          <label for="imp-type" class="block text-xs font-semibold text-slate-700">
            Jenis Data Induk
          </label>
          <select id="imp-type" v-model="entityType" name="entityType" class="ui-select mt-1">
            <option value="students">Murid (NIS, Nama, L/P, Tgl Lahir, Kelas)</option>
            <option value="teachers">Guru (ID Guru, Nama)</option>
            <option value="guardians">Wali Murid (Nama, No. HP, NIS Murid, Hubungan)</option>
          </select>
        </div>

        <div class="sm:col-span-5">
          <label for="imp-file" class="block text-xs font-semibold text-slate-700">
            Pilih File CSV (maks. 2 MB)
          </label>
          <input
            id="imp-file"
            ref="fileInputRef"
            type="file"
            accept=".csv,text/csv"
            class="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-50"
            @change="handleFileChange"
          />
        </div>

        <div class="flex items-end sm:col-span-3">
          <button
            type="button"
            :disabled="!selectedFile || loadingPreview"
            class="ui-btn ui-btn-primary w-full"
            @click="runPreview"
          >
            {{ loadingPreview ? 'Memeriksa...' : 'Pratinjau & Validasi' }}
          </button>
        </div>
      </div>

      <div v-if="preview" class="mt-6 space-y-4 border-t border-slate-100 pt-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-2 text-xs font-semibold">
            <span class="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
              Valid: {{ preview.validCount }}
            </span>
            <span class="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              Dilewati: {{ preview.skipCount }}
            </span>
            <span class="rounded-full bg-red-50 px-3 py-1 text-red-700">
              Error: {{ preview.errorCount }}
            </span>
          </div>

          <button
            type="button"
            :disabled="committing || preview.validCount === 0"
            class="ui-btn ui-btn-primary ui-btn-sm"
            @click="commitImport"
          >
            {{ committing ? 'Menyimpan...' : `Simpan ${preview.validCount} Baris Valid` }}
          </button>
        </div>

        <div tabindex="0" role="region" aria-label="Pratinjau baris CSV" class="ui-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th scope="col">Baris</th>
                <th scope="col">Status</th>
                <th scope="col">Ringkasan Data</th>
                <th scope="col">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in preview.rows" :key="r.rowNumber">
                <th scope="row" class="tabular-nums text-xs">#{{ r.rowNumber }}</th>
                <td>
                  <span
                    class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    :class="
                      r.status === 'valid'
                        ? 'bg-emerald-50 text-emerald-800'
                        : r.status === 'skip'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-red-50 text-red-700'
                    "
                  >
                    {{ r.status === 'valid' ? 'Valid' : r.status === 'skip' ? 'Lewati' : 'Error' }}
                  </span>
                </td>
                <td class="font-mono text-xs text-slate-700">
                  {{ Object.values(r.data).filter(Boolean).join(' · ') }}
                </td>
                <td class="text-xs text-slate-600">{{ r.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section
      v-if="credentials.length > 0"
      class="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-sm"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-bold text-amber-950">
            Kredensial Akun Baru ({{ credentials.length }} akun)
          </h3>
          <p class="mt-0.5 text-xs text-amber-900">
            Password sementara hanya tampil sekali ini. Unduh CSV kredensial sebelum meninggalkan halaman.
          </p>
        </div>
        <button type="button" class="ui-btn ui-btn-primary ui-btn-sm" @click="downloadCredentialsCsv">
          Unduh CSV Kredensial
        </button>
      </div>

      <div tabindex="0" role="region" aria-label="Kredensial akun hasil impor" class="ui-table-wrap mt-4">
        <table class="ui-table">
          <thead>
            <tr>
              <th scope="col">ID Login</th>
              <th scope="col">Nama Lengkap</th>
              <th scope="col">Password Sementara</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in credentials" :key="c.loginId">
              <th scope="row" class="font-mono text-xs">{{ c.loginId }}</th>
              <td class="text-sm font-medium text-slate-900">{{ c.fullName }}</td>
              <td class="font-mono text-xs font-bold text-blue-700">{{ c.temporaryPassword }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 class="text-sm font-bold text-slate-900">Riwayat Impor CSV</h3>
      <div tabindex="0" role="region" aria-label="Riwayat impor CSV" class="ui-table-wrap mt-3">
        <table class="ui-table ui-table-responsive">
          <thead>
            <tr>
              <th scope="col">File</th>
              <th scope="col">Jenis</th>
              <th scope="col">Hasil</th>
              <th scope="col">Oleh</th>
              <th scope="col">Waktu</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in batches" :key="b.id">
              <th scope="row" class="font-mono text-xs">{{ b.fileName }}</th>
              <td data-label="Jenis" class="text-xs font-semibold text-slate-700">
                {{ ENTITY_LABELS[b.entityType] }}
              </td>
              <td data-label="Hasil" class="tabular-nums text-xs text-slate-600">
                {{ b.createdRows }} dibuat · {{ b.skippedRows }} dilewati · {{ b.failedRows }} gagal
              </td>
              <td data-label="Oleh" class="text-xs text-slate-600">
                {{ b.importedByName ?? '—' }}
              </td>
              <td data-label="Waktu" class="tabular-nums text-xs text-slate-500">
                {{ new Date(b.createdAt).toLocaleString('id-ID') }}
              </td>
            </tr>
            <tr v-if="batches.length === 0">
              <td colspan="5" class="px-4 py-6 text-center text-xs text-slate-500">
                Belum ada riwayat impor CSV.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
