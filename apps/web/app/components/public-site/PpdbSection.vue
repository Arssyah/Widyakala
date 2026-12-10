<script setup lang="ts">
import type { PpdbApplicationItem, PpdbStatus } from '~/types/public-site';

const props = defineProps<{ applications: PpdbApplicationItem[] }>();
const emit = defineEmits<{ refresh: [] }>();
const toast = useToast();

async function review(
  app: PpdbApplicationItem,
  status: Exclude<PpdbStatus, 'submitted'>,
) {
  const reviewNote =
    status === 'rejected'
      ? window.prompt('Catatan penolakan (opsional):') ?? undefined
      : undefined;
  try {
    await $fetch(`/api/v1/public-site/ppdb/${app.id}/review`, {
      method: 'POST',
      body: { status, reviewNote },
    });
    toast.success(`Status ${app.registrationCode} diperbarui.`);
    emit('refresh');
  } catch {
    toast.error('Gagal memperbarui status PPDB.');
  }
}

function badge(status: PpdbStatus): { label: string; cls: string } {
  const map: Record<PpdbStatus, { label: string; cls: string }> = {
    submitted: { label: 'Baru Masuk', cls: 'bg-amber-100 text-amber-800' },
    verified: { label: 'Terverifikasi', cls: 'bg-blue-100 text-blue-800' },
    accepted: { label: 'Diterima', cls: 'bg-emerald-100 text-emerald-800' },
    rejected: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-700' },
  };
  return map[status];
}
</script>

<template>
  <div class="ui-card overflow-hidden">
    <div class="overflow-x-auto">
      <table class="ui-table">
        <thead>
          <tr>
            <th>Kode & TA</th>
            <th>Calon Murid</th>
            <th>Wali & Kontak</th>
            <th>Status</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!props.applications.length">
            <td colspan="5" class="py-8 text-center text-sm text-slate-500">
              Belum ada pendaftar PPDB.
            </td>
          </tr>
          <tr v-for="app in props.applications" :key="app.id">
            <td>
              <div class="font-mono text-xs font-semibold text-slate-900">
                {{ app.registrationCode }}
              </div>
              <div class="text-xs text-slate-500">{{ app.academicYearLabel }}</div>
            </td>
            <td>
              <div class="font-medium text-slate-900">
                {{ app.studentFullName }} ({{ app.gender }})
              </div>
              <div class="text-xs text-slate-500">
                Lahir: {{ app.birthDate }}
                <span v-if="app.previousSchool"> · {{ app.previousSchool }}</span>
              </div>
            </td>
            <td>
              <div class="text-slate-800">{{ app.guardianName }}</div>
              <div class="text-xs text-slate-500">{{ app.guardianPhone }}</div>
            </td>
            <td>
              <span
                class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="badge(app.status).cls"
              >
                {{ badge(app.status).label }}
              </span>
              <div v-if="app.reviewNote" class="mt-0.5 text-xs text-slate-500">
                {{ app.reviewNote }}
              </div>
            </td>
            <td class="space-x-2 whitespace-nowrap text-right text-xs">
              <button
                v-if="app.status === 'submitted'"
                type="button"
                class="font-medium text-blue-600 hover:underline"
                @click="review(app, 'verified')"
              >
                Verifikasi
              </button>
              <button
                v-if="app.status !== 'accepted'"
                type="button"
                class="font-medium text-emerald-700 hover:underline"
                @click="review(app, 'accepted')"
              >
                Terima
              </button>
              <button
                v-if="app.status !== 'rejected'"
                type="button"
                class="font-medium text-rose-600 hover:underline"
                @click="review(app, 'rejected')"
              >
                Tolak
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
