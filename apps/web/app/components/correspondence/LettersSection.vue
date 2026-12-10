<script setup lang="ts">
import type { LetterItem, LetterTemplateItem } from '~/types/correspondence';

const props = defineProps<{
  letters: LetterItem[];
  templates: LetterTemplateItem[];
  canCreate: boolean;
  canApprove: boolean;
}>();

const emit = defineEmits<{ refresh: [] }>();
const toast = useToast();
const { tenant } = useTenant();

const form = reactive({
  templateId: '',
  direction: 'outgoing' as 'outgoing' | 'incoming',
  letterNumber: '',
  subject: '',
  recipient: '',
  letterDate: new Date().toISOString().slice(0, 10),
  body: '',
});

const saving = ref(false);
const errorMsg = ref('');
const previewLetter = ref<LetterItem | null>(null);

watch(
  () => form.templateId,
  (id) => {
    const tpl = props.templates.find((t) => t.id === id);
    if (tpl) {
      form.body = tpl.bodyTemplate;
    }
  },
);

async function createLetter() {
  errorMsg.value = '';
  saving.value = true;
  try {
    await $fetch('/api/v1/correspondence/letters', {
      method: 'POST',
      body: {
        templateId: form.templateId || null,
        direction: form.direction,
        letterNumber: form.letterNumber || undefined,
        subject: form.subject,
        recipient: form.recipient,
        letterDate: form.letterDate,
        body: form.body || undefined,
      },
    });
    form.letterNumber = '';
    form.subject = '';
    form.recipient = '';
    form.body = '';
    form.templateId = '';
    toast.success('Draf surat berhasil dibuat.');
    emit('refresh');
  } catch (err: unknown) {
    errorMsg.value =
      (err as { data?: { message?: string | string[] } })?.data?.message?.toString() ||
      'Gagal membuat surat.';
  } finally {
    saving.value = false;
  }
}

async function submitApproval(letter: LetterItem) {
  try {
    await $fetch(`/api/v1/correspondence/letters/${letter.id}/submit`, {
      method: 'POST',
    });
    toast.success(`Surat ${letter.letterNumber} diajukan ke Kepala Sekolah.`);
    emit('refresh');
  } catch {
    toast.error('Gagal mengajukan persetujuan surat.');
  }
}

async function decide(letter: LetterItem, decision: 'approved' | 'rejected') {
  const note =
    decision === 'rejected'
      ? window.prompt('Catatan penolakan (opsional):') ?? undefined
      : undefined;
  try {
    await $fetch(`/api/v1/correspondence/letters/${letter.id}/decide`, {
      method: 'POST',
      body: { decision, note },
    });
    toast.success(
      decision === 'approved'
        ? `Surat ${letter.letterNumber} disetujui.`
        : `Surat ${letter.letterNumber} ditolak.`,
    );
    emit('refresh');
  } catch {
    toast.error('Gagal memproses persetujuan surat.');
  }
}

function statusBadge(status: LetterItem['status']): { label: string; cls: string } {
  const map: Record<LetterItem['status'], { label: string; cls: string }> = {
    draft: { label: 'Draf', cls: 'bg-slate-100 text-slate-700' },
    pending_approval: { label: 'Menunggu Kepsek', cls: 'bg-amber-100 text-amber-800' },
    approved: { label: 'Disetujui', cls: 'bg-emerald-100 text-emerald-800' },
    rejected: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-700' },
    archived: { label: 'Diarsipkan', cls: 'bg-blue-100 text-blue-800' },
  };
  return map[status];
}

function printPreview() {
  if (import.meta.client) {
    window.print();
  }
}
</script>

<template>
  <div class="space-y-6">
    <form
      v-if="canCreate"
      class="ui-card space-y-4 p-5 print:hidden"
      @submit.prevent="createLetter"
    >
      <h2 class="text-base font-semibold text-slate-900">Buat Surat Resmi</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="ui-label">Template (Opsional)</label>
          <select v-model="form.templateId" class="ui-input">
            <option value="">-- Tulis manual --</option>
            <option v-for="t in props.templates" :key="t.id" :value="t.id">
              {{ t.code }} — {{ t.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="ui-label">Jenis</label>
          <select v-model="form.direction" class="ui-input">
            <option value="outgoing">Surat Keluar</option>
            <option value="incoming">Surat Masuk</option>
          </select>
        </div>
        <div>
          <label class="ui-label">Nomor Surat (Kosongkan = Otomatis)</label>
          <input
            v-model="form.letterNumber"
            type="text"
            class="ui-input"
            placeholder="001/SK/2026"
          >
        </div>
        <div>
          <label class="ui-label">Tanggal Surat</label>
          <input v-model="form.letterDate" type="date" class="ui-input" required>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="ui-label">Perihal</label>
          <input
            v-model="form.subject"
            type="text"
            class="ui-input"
            placeholder="Undangan Rapat Wali Murid"
            required
          >
        </div>
        <div>
          <label class="ui-label">Tujuan / Pengirim</label>
          <input
            v-model="form.recipient"
            type="text"
            class="ui-input"
            placeholder="Orang Tua / Wali Murid Kelas 1–6"
            required
          >
        </div>
      </div>

      <div>
        <label class="ui-label">Isi Surat</label>
        <textarea
          v-model="form.body"
          rows="5"
          class="ui-input text-sm"
          placeholder="Tulis isi surat atau pilih template di atas..."
          required
        />
      </div>

      <p v-if="errorMsg" class="text-sm text-rose-600">{{ errorMsg }}</p>

      <div class="flex justify-end">
        <button type="submit" class="ui-btn-primary" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Buat Draf Surat' }}
        </button>
      </div>
    </form>

    <div class="ui-card overflow-hidden print:hidden">
      <div class="overflow-x-auto">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Nomor & Tanggal</th>
              <th>Perihal & Tujuan</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!props.letters.length">
              <td colspan="4" class="py-8 text-center text-sm text-slate-500">
                Belum ada surat tercatat.
              </td>
            </tr>
            <tr v-for="l in props.letters" :key="l.id">
              <td>
                <div class="font-mono text-xs font-semibold text-slate-900">
                  {{ l.letterNumber }}
                </div>
                <div class="text-xs text-slate-500">
                  {{ l.letterDate }} · {{ l.direction === 'outgoing' ? 'Keluar' : 'Masuk' }}
                </div>
              </td>
              <td>
                <div class="font-medium text-slate-900">{{ l.subject }}</div>
                <div class="text-xs text-slate-500">Kepada: {{ l.recipient }}</div>
                <div v-if="l.approvalNote" class="mt-0.5 text-xs text-rose-600">
                  Catatan: {{ l.approvalNote }}
                </div>
              </td>
              <td>
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                  :class="statusBadge(l.status).cls"
                >
                  {{ statusBadge(l.status).label }}
                </span>
              </td>
              <td class="space-x-2 whitespace-nowrap text-right text-xs">
                <button
                  type="button"
                  class="font-medium text-blue-600 hover:underline"
                  @click="previewLetter = l"
                >
                  Pratinjau / Cetak
                </button>
                <button
                  v-if="canCreate && (l.status === 'draft' || l.status === 'rejected')"
                  type="button"
                  class="font-medium text-amber-700 hover:underline"
                  @click="submitApproval(l)"
                >
                  Ajukan
                </button>
                <button
                  v-if="canApprove && l.status === 'pending_approval'"
                  type="button"
                  class="font-medium text-emerald-700 hover:underline"
                  @click="decide(l, 'approved')"
                >
                  Setujui
                </button>
                <button
                  v-if="canApprove && l.status === 'pending_approval'"
                  type="button"
                  class="font-medium text-rose-600 hover:underline"
                  @click="decide(l, 'rejected')"
                >
                  Tolak
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Pratinjau & Cetak Surat -->
    <div
      v-if="previewLetter"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0"
    >
      <div
        class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl print:max-h-none print:max-w-none print:rounded-none print:shadow-none"
      >
        <div class="mb-4 flex items-center justify-between border-b pb-3 print:hidden">
          <h3 class="font-semibold text-slate-900">Pratinjau Cetak Surat</h3>
          <div class="flex gap-2">
            <button type="button" class="ui-btn-primary text-xs" @click="printPreview">
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              class="ui-btn-secondary text-xs"
              @click="previewLetter = null"
            >
              Tutup
            </button>
          </div>
        </div>

        <div class="space-y-4">
          <div class="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
            <img
              v-if="tenant?.logoUrl"
              :src="tenant.logoUrl"
              alt="Logo Sekolah"
              class="h-14 w-14 object-contain"
            >
            <div>
              <p class="text-lg font-bold uppercase tracking-wide text-slate-900">
                {{ tenant?.name || 'Sekolah' }}
              </p>
              <p class="text-xs text-slate-600">
                Jenjang {{ tenant?.levelCode || 'SD' }} · Dokumen Resmi Tata Usaha
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 text-xs text-slate-700">
            <div>
              <span class="font-semibold">Nomor:</span> {{ previewLetter.letterNumber }}
            </div>
            <div class="text-right">
              <span class="font-semibold">Tanggal:</span> {{ previewLetter.letterDate }}
            </div>
            <div class="col-span-2">
              <span class="font-semibold">Perihal:</span> {{ previewLetter.subject }}
            </div>
            <div class="col-span-2">
              <span class="font-semibold">Kepada:</span> {{ previewLetter.recipient }}
            </div>
          </div>

          <div class="whitespace-pre-wrap pt-2 text-sm leading-relaxed text-slate-900">
            {{ previewLetter.renderedBody }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
