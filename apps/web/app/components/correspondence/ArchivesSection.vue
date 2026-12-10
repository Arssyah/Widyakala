<script setup lang="ts">
import type { DocumentArchiveItem, LetterItem } from '~/types/correspondence';

const props = defineProps<{
  archives: DocumentArchiveItem[];
  letters: LetterItem[];
  canUpload: boolean;
  isAdmin: boolean;
}>();

const emit = defineEmits<{ refresh: [] }>();
const toast = useToast();

const form = reactive({
  archiveCode: '',
  title: '',
  category: 'Surat Resmi',
  documentDate: new Date().toISOString().slice(0, 10),
  retentionYears: 10,
  letterId: '',
  notes: '',
});

const selectedFile = ref<File | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const saving = ref(false);
const errorMsg = ref('');

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
}

async function uploadArchive() {
  errorMsg.value = '';
  if (!selectedFile.value) {
    errorMsg.value = 'Pilih file PDF, JPG, atau PNG terlebih dahulu.';
    return;
  }

  saving.value = true;
  try {
    const fd = new FormData();
    fd.append('file', selectedFile.value);
    fd.append('title', form.title);
    fd.append('category', form.category);
    fd.append('documentDate', form.documentDate);
    fd.append('retentionYears', String(form.retentionYears));
    if (form.archiveCode.trim()) fd.append('archiveCode', form.archiveCode.trim());
    if (form.letterId) fd.append('letterId', form.letterId);
    if (form.notes.trim()) fd.append('notes', form.notes.trim());

    await $fetch('/api/v1/correspondence/archives', {
      method: 'POST',
      body: fd,
    });

    form.archiveCode = '';
    form.title = '';
    form.letterId = '';
    form.notes = '';
    selectedFile.value = null;
    if (fileInputRef.value) fileInputRef.value.value = '';
    toast.success('Dokumen berhasil diarsipkan dengan checksum SHA-256.');
    emit('refresh');
  } catch (err: unknown) {
    errorMsg.value =
      (err as { data?: { message?: string | string[] } })?.data?.message?.toString() ||
      'Gagal mengunggah arsip dokumen.';
  } finally {
    saving.value = false;
  }
}

async function deleteArchive(item: DocumentArchiveItem) {
  try {
    await $fetch(`/api/v1/correspondence/archives/${item.id}`, {
      method: 'DELETE',
    });
    toast.success(`Arsip ${item.archiveCode} dihapus.`);
    emit('refresh');
  } catch {
    toast.error('Gagal menghapus dokumen arsip.');
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
</script>

<template>
  <div class="space-y-6">
    <form
      v-if="canUpload"
      class="ui-card space-y-4 p-5"
      @submit.prevent="uploadArchive"
    >
      <div>
        <h2 class="text-base font-semibold text-slate-900">
          Unggah Arsip Dokumen Jangka Panjang (Bawaan 10 Tahun)
        </h2>
        <p class="text-xs text-slate-500">
          File disimpan di volume arsip terpisah dari database dengan checksum SHA-256.
          Format: PDF, JPG, PNG (maks. 10 MB).
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="ui-label">Kode Arsip (Otomatis jika kosong)</label>
          <input
            v-model="form.archiveCode"
            type="text"
            class="ui-input uppercase"
            placeholder="ARS-2026-0001"
          >
        </div>
        <div class="sm:col-span-2">
          <label class="ui-label">Judul Dokumen</label>
          <input
            v-model="form.title"
            type="text"
            class="ui-input"
            placeholder="SK Pengangkatan Wali Kelas TA 2026/2027"
            required
          >
        </div>
        <div>
          <label class="ui-label">Kategori</label>
          <input v-model="form.category" type="text" class="ui-input">
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="ui-label">Tanggal Dokumen</label>
          <input v-model="form.documentDate" type="date" class="ui-input" required>
        </div>
        <div>
          <label class="ui-label">Masa Simpan (Tahun)</label>
          <input
            v-model.number="form.retentionYears"
            type="number"
            min="1"
            max="50"
            class="ui-input"
            required
          >
        </div>
        <div>
          <label class="ui-label">Tautkan ke Surat (Opsional)</label>
          <select v-model="form.letterId" class="ui-input">
            <option value="">-- Tidak ditautkan --</option>
            <option v-for="l in props.letters" :key="l.id" :value="l.id">
              {{ l.letterNumber }} — {{ l.subject }}
            </option>
          </select>
        </div>
        <div>
          <label class="ui-label">File Dokumen (PDF/JPG/PNG)</label>
          <input
            ref="fileInputRef"
            type="file"
            accept=".pdf,image/jpeg,image/png"
            class="ui-input text-xs"
            required
            @change="onFileChange"
          >
        </div>
      </div>

      <p v-if="errorMsg" class="text-sm text-rose-600">{{ errorMsg }}</p>

      <div class="flex justify-end">
        <button type="submit" class="ui-btn-primary" :disabled="saving">
          {{ saving ? 'Mengunggah...' : 'Simpan ke Arsip' }}
        </button>
      </div>
    </form>

    <div class="ui-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Kode & Tanggal</th>
              <th>Judul & Berkas</th>
              <th>Retensi</th>
              <th>Checksum SHA-256</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!props.archives.length">
              <td colspan="5" class="py-8 text-center text-sm text-slate-500">
                Belum ada dokumen yang diarsipkan.
              </td>
            </tr>
            <tr v-for="a in props.archives" :key="a.id">
              <td>
                <div class="font-mono text-xs font-semibold text-slate-900">
                  {{ a.archiveCode }}
                </div>
                <div class="text-xs text-slate-500">{{ a.documentDate }}</div>
              </td>
              <td>
                <div class="font-medium text-slate-900">{{ a.title }}</div>
                <div class="text-xs text-slate-500">
                  {{ a.category }} · {{ a.originalFilename }} ({{ formatSize(a.fileSize) }})
                </div>
              </td>
              <td>
                <span class="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  {{ a.retentionYears }} th (s.d. {{ a.retentionUntil }})
                </span>
              </td>
              <td class="font-mono text-[11px] text-slate-500">
                {{ a.sha256Checksum.slice(0, 12) }}…
              </td>
              <td class="space-x-3 whitespace-nowrap text-right text-xs">
                <a
                  :href="`/api/v1/correspondence/archives/${a.id}/file`"
                  target="_blank"
                  rel="noopener"
                  class="font-medium text-blue-600 hover:underline"
                >
                  Lihat / Unduh
                </a>
                <button
                  v-if="isAdmin"
                  type="button"
                  class="font-medium text-rose-600 hover:underline"
                  @click="deleteArchive(a)"
                >
                  Hapus
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
