<script setup lang="ts">
import type { ExcuseQueueItem } from '~/types/attendance';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  canVerify: boolean;
}>();

const items = ref<ExcuseQueueItem[]>([]);
const loading = ref(true);
const errorMessage = ref('');
const uploadingRecordId = ref<string | null>(null);

async function loadExcuses(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ items: ExcuseQueueItem[] }>('/api/v1/attendance/excuses');
    items.value = res.items;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat daftar surat sakit/izin.');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadExcuses();
});

async function handleUpload(recordId: string, event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingRecordId.value = recordId;
  errorMessage.value = '';
  try {
    const form = new FormData();
    form.append('file', file);
    await $fetch(`/api/v1/attendance/records/${recordId}/excuse-file`, {
      method: 'POST',
      body: form,
    });
    input.value = '';
    await loadExcuses();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mengunggah lampiran surat.');
  } finally {
    uploadingRecordId.value = null;
  }
}

async function verify(recordId: string, decision: 'approved' | 'rejected'): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/attendance/records/${recordId}/verify`, {
      method: 'POST',
      body: { decision },
    });
    await loadExcuses();
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memverifikasi surat.');
  }
}

const EXCUSE_LABELS: Record<string, { text: string; cls: string }> = {
  none: { text: 'Belum diunggah', cls: 'bg-slate-100 text-slate-700' },
  submitted: { text: 'Menunggu verifikasi', cls: 'bg-sky-50 text-sky-800' },
  approved: { text: 'Disetujui', cls: 'bg-emerald-50 text-emerald-800' },
  rejected: { text: 'Ditolak', cls: 'bg-red-50 text-red-700' },
};
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="errorMessage"
      role="alert"
      class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
    >
      {{ errorMessage }}
    </div>

    <div
      v-if="loading"
      class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
    >
      Memuat daftar surat sakit / izin...
    </div>

    <div
      v-else
      tabindex="0"
      role="region"
      aria-labelledby="excuses-table-caption"
      class="ui-table-wrap"
    >
      <table class="ui-table ui-table-responsive">
        <caption id="excuses-table-caption" class="visually-hidden">
          Daftar surat sakit dan izin murid
        </caption>
        <thead>
          <tr>
            <th scope="col">Murid</th>
            <th scope="col">Tanggal & Status</th>
            <th scope="col">Batas 3 Hari Sekolah</th>
            <th scope="col">Lampiran Surat</th>
            <th scope="col" class="text-right">Status & Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.recordId">
            <th scope="row">
              <div class="font-semibold text-slate-900">{{ item.studentName }}</div>
              <div class="text-xs font-normal text-slate-500">
                <span class="font-mono">{{ item.studentNis }}</span> · Kelas {{ item.className }}
              </div>
            </th>
            <td data-label="Tanggal" class="text-xs">
              <span class="font-mono font-semibold text-slate-800">{{ item.date }}</span>
              <span
                class="ml-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase"
                :class="item.status === 'sakit' ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-800'"
              >
                {{ item.status }}
              </span>
            </td>
            <td data-label="Batas Surat" class="text-xs">
              <span class="font-mono font-semibold text-slate-800">{{ item.excuseDueOn ?? '—' }}</span>
              <span
                v-if="item.isOverdue"
                class="ml-1.5 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700"
              >
                Lewat batas
              </span>
            </td>
            <td data-label="Lampiran" class="text-xs">
              <div class="flex flex-wrap items-center gap-2">
                <a
                  v-if="item.latestFile"
                  :href="`/api/v1/attendance/excuse-files/${item.latestFile.id}`"
                  target="_blank"
                  rel="noopener"
                  class="font-semibold text-blue-700 underline"
                >
                  {{ item.latestFile.originalName }}
                </a>
                <label class="ui-btn ui-btn-secondary ui-btn-sm cursor-pointer">
                  <span>{{ uploadingRecordId === item.recordId ? 'Mengunggah...' : 'Unggah Surat' }}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    class="visually-hidden"
                    @change="handleUpload(item.recordId, $event)"
                  />
                </label>
              </div>
            </td>
            <td data-label="Aksi" class="text-right">
              <div class="inline-flex flex-wrap items-center justify-end gap-1.5">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="EXCUSE_LABELS[item.excuseStatus]?.cls ?? 'bg-slate-100 text-slate-700'"
                >
                  {{ EXCUSE_LABELS[item.excuseStatus]?.text ?? item.excuseStatus }}
                </span>
                <template v-if="props.canVerify && item.excuseStatus === 'submitted'">
                  <TableIconButton
                    tooltip="Setujui Surat"
                    :aria-label="`Setujui surat ${item.studentName} tanggal ${item.date}`"
                    variant="success"
                    @click="verify(item.recordId, 'approved')"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </TableIconButton>
                  <TableIconButton
                    tooltip="Tolak Surat"
                    :aria-label="`Tolak surat ${item.studentName} tanggal ${item.date}`"
                    variant="danger"
                    @click="verify(item.recordId, 'rejected')"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <line x1="18" x2="6" y1="6" y2="18" />
                      <line x1="6" x2="18" y1="6" y2="18" />
                    </svg>
                  </TableIconButton>
                </template>
              </div>
            </td>
          </tr>
          <tr v-if="items.length === 0">
            <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada catatan sakit atau izin.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
