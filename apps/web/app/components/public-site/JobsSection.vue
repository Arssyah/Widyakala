<script setup lang="ts">
import type { JobRoleType, JobVacancyItem } from '~/types/public-site';

const props = defineProps<{ jobs: JobVacancyItem[] }>();
const emit = defineEmits<{ refresh: [] }>();
const toast = useToast();

const form = reactive({
  title: '',
  roleType: 'guru' as JobRoleType,
  employmentType: 'tetap',
  description: '',
  requirements: '',
  deadline: '',
  contactInfo: '',
});

const saving = ref(false);
const errorMsg = ref('');

async function createJob() {
  errorMsg.value = '';
  saving.value = true;
  try {
    await $fetch('/api/v1/public-site/jobs', {
      method: 'POST',
      body: {
        ...form,
        deadline: form.deadline || null,
      },
    });
    form.title = '';
    form.description = '';
    form.requirements = '';
    form.deadline = '';
    toast.success('Lowongan kerja berhasil dipublikasikan.');
    emit('refresh');
  } catch (err: unknown) {
    errorMsg.value =
      (err as { data?: { message?: string | string[] } })?.data?.message?.toString() ||
      'Gagal menambahkan lowongan.';
  } finally {
    saving.value = false;
  }
}

async function toggleJob(job: JobVacancyItem) {
  try {
    await $fetch(`/api/v1/public-site/jobs/${job.id}/toggle`, {
      method: 'PATCH',
    });
    toast.success(job.isOpen ? 'Lowongan ditutup.' : 'Lowongan dibuka kembali.');
    emit('refresh');
  } catch {
    toast.error('Gagal mengubah status lowongan.');
  }
}

async function deleteJob(job: JobVacancyItem) {
  try {
    await $fetch(`/api/v1/public-site/jobs/${job.id}`, { method: 'DELETE' });
    toast.success('Lowongan dihapus.');
    emit('refresh');
  } catch {
    toast.error('Gagal menghapus lowongan.');
  }
}
</script>

<template>
  <div class="space-y-6">
    <form class="ui-card space-y-4 p-5" @submit.prevent="createJob">
      <h2 class="text-base font-semibold text-slate-900">Tambah Info Lowongan Guru / Staff</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="sm:col-span-2">
          <label class="ui-label">Posisi / Judul Lowongan</label>
          <input
            v-model="form.title"
            type="text"
            class="ui-input"
            placeholder="Guru Kelas SD / Staff Tata Usaha"
            required
          >
        </div>
        <div>
          <label class="ui-label">Kategori</label>
          <select v-model="form.roleType" class="ui-input">
            <option value="guru">Guru</option>
            <option value="staff">Staff</option>
            <option value="lainnya">Lainnya</option>
          </select>
        </div>
        <div>
          <label class="ui-label">Status Kepegawaian</label>
          <input v-model="form.employmentType" type="text" class="ui-input" placeholder="tetap / honorer">
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="ui-label">Deskripsi Pekerjaan</label>
          <textarea v-model="form.description" rows="3" class="ui-input" required />
        </div>
        <div>
          <label class="ui-label">Persyaratan (Opsional)</label>
          <textarea v-model="form.requirements" rows="3" class="ui-input" />
        </div>
        <div>
          <label class="ui-label">Batas Lamaran (Opsional)</label>
          <input v-model="form.deadline" type="date" class="ui-input">
        </div>
        <div>
          <label class="ui-label">Kontak Pengiriman Lamaran</label>
          <input
            v-model="form.contactInfo"
            type="text"
            class="ui-input"
            placeholder="Email / WhatsApp Tata Usaha"
          >
        </div>
      </div>

      <p v-if="errorMsg" class="text-sm text-rose-600">{{ errorMsg }}</p>

      <div class="flex justify-end">
        <button type="submit" class="ui-btn-primary" :disabled="saving">
          {{ saving ? 'Menyimpan...' : 'Publikasikan Lowongan' }}
        </button>
      </div>
    </form>

    <div class="ui-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Posisi</th>
              <th>Kategori</th>
              <th>Batas</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!props.jobs.length">
              <td colspan="5" class="py-8 text-center text-sm text-slate-500">
                Belum ada lowongan kerja tercatat.
              </td>
            </tr>
            <tr v-for="j in props.jobs" :key="j.id">
              <td class="font-medium text-slate-900">{{ j.title }}</td>
              <td class="uppercase text-xs text-slate-600">
                {{ j.roleType }} · {{ j.employmentType }}
              </td>
              <td class="text-xs text-slate-500">{{ j.deadline || '-' }}</td>
              <td>
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                  :class="j.isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'"
                >
                  {{ j.isOpen ? 'Dibuka' : 'Ditutup' }}
                </span>
              </td>
              <td class="space-x-3 whitespace-nowrap text-right text-xs">
                <button
                  type="button"
                  class="font-medium text-blue-600 hover:underline"
                  @click="toggleJob(j)"
                >
                  {{ j.isOpen ? 'Tutup' : 'Buka' }}
                </button>
                <button
                  type="button"
                  class="font-medium text-rose-600 hover:underline"
                  @click="deleteJob(j)"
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
