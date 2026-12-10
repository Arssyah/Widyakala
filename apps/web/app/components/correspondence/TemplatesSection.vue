<script setup lang="ts">
import type { LetterTemplateItem } from '~/types/correspondence';

const props = defineProps<{
  templates: LetterTemplateItem[];
  canManage: boolean;
}>();

const emit = defineEmits<{ refresh: [] }>();
const toast = useToast();

const form = reactive({
  code: '',
  name: '',
  category: 'Surat Keterangan',
  numberPrefix: 'SK',
  bodyTemplate:
    'Kepada Yth. {{penerima}}\n\nDengan hormat,\nSehubungan dengan {{perihal}}, bersama ini {{nama_sekolah}} menyampaikan surat bernomor {{nomor_surat}} tertanggal {{tanggal_surat}}.\n\nDemikian disampaikan. Atas perhatian Bapak/Ibu kami ucapkan terima kasih.',
});

const saving = ref(false);
const errorMsg = ref('');

async function createTemplate() {
  errorMsg.value = '';
  saving.value = true;
  try {
    await $fetch('/api/v1/correspondence/templates', {
      method: 'POST',
      body: { ...form },
    });
    form.code = '';
    form.name = '';
    toast.success('Template surat berhasil disimpan.');
    emit('refresh');
  } catch (err: unknown) {
    errorMsg.value =
      (err as { data?: { message?: string | string[] } })?.data?.message?.toString() ||
      'Gagal menyimpan template surat.';
  } finally {
    saving.value = false;
  }
}

async function deleteTemplate(tpl: LetterTemplateItem) {
  try {
    await $fetch(`/api/v1/correspondence/templates/${tpl.id}`, {
      method: 'DELETE',
    });
    toast.success(`Template "${tpl.name}" dihapus.`);
    emit('refresh');
  } catch {
    toast.error('Gagal menghapus template surat.');
  }
}
</script>

<template>
  <div class="space-y-6">
    <form
      v-if="canManage"
      class="ui-card space-y-4 p-5"
      @submit.prevent="createTemplate"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-base font-semibold text-slate-900">
          Tambah Template Surat Resmi
        </h2>
        <span class="text-xs text-slate-500">
          Variabel: <code>&#123;&#123;nama_sekolah&#125;&#125;</code>,
          <code>&#123;&#123;nomor_surat&#125;&#125;</code>,
          <code>&#123;&#123;tanggal_surat&#125;&#125;</code>,
          <code>&#123;&#123;penerima&#125;&#125;</code>,
          <code>&#123;&#123;perihal&#125;&#125;</code>
        </span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="ui-label">Kode Template</label>
          <input
            v-model="form.code"
            type="text"
            class="ui-input uppercase"
            placeholder="SK-AKTIF"
            required
          >
        </div>
        <div>
          <label class="ui-label">Nama Template</label>
          <input
            v-model="form.name"
            type="text"
            class="ui-input"
            placeholder="Surat Keterangan Aktif"
            required
          >
        </div>
        <div>
          <label class="ui-label">Kategori</label>
          <input
            v-model="form.category"
            type="text"
            class="ui-input"
            placeholder="Surat Keterangan"
          >
        </div>
        <div>
          <label class="ui-label">Awalan Nomor Surat</label>
          <input
            v-model="form.numberPrefix"
            type="text"
            class="ui-input uppercase"
            placeholder="SK"
          >
        </div>
      </div>

      <div>
        <label class="ui-label">Isi Template</label>
        <textarea
          v-model="form.bodyTemplate"
          rows="5"
          class="ui-input font-mono text-xs"
          required
        />
      </div>

      <p v-if="errorMsg" class="text-sm text-rose-600">{{ errorMsg }}</p>

      <div class="flex justify-end">
        <button type="submit" class="ui-btn-primary" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Simpan Template' }}
        </button>
      </div>
    </form>

    <div class="ui-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Template</th>
              <th>Kategori</th>
              <th>Awalan Nomor</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!props.templates.length">
              <td colspan="5" class="py-8 text-center text-sm text-slate-500">
                Belum ada template surat resmi.
              </td>
            </tr>
            <tr v-for="tpl in props.templates" :key="tpl.id">
              <td class="font-mono text-xs font-semibold text-slate-800">
                {{ tpl.code }}
              </td>
              <td class="font-medium text-slate-900">{{ tpl.name }}</td>
              <td class="text-slate-600">{{ tpl.category }}</td>
              <td class="font-mono text-xs text-slate-600">{{ tpl.numberPrefix }}</td>
              <td class="text-right">
                <button
                  v-if="canManage"
                  type="button"
                  class="text-xs font-medium text-rose-600 hover:underline"
                  @click="deleteTemplate(tpl)"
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
