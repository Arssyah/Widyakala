<script setup lang="ts">
interface RelatedDataSummary {
  classEnrollments: number;
  guardianLinks: number;
  homeroomClasses: number;
  teachingAssignments: number;
  attendanceRecords: number;
  attendanceExcuseFiles: number;
  gradeEntries: number;
  reportCards: number;
}

interface DeletionRequestItem {
  id: string;
  targetUserId: string | null;
  targetLoginId: string;
  targetFullName: string;
  targetUserType: string;
  reason: string;
  relatedDataSummary: RelatedDataSummary;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  requesterName: string | null;
  deciderName: string | null;
  decisionNote: string | null;
  decidedAt: string | null;
  executedAt: string | null;
  createdAt: string;
}

const { user } = useAuth();
const toast = useToast();

const isKepalaSekolah = computed(() =>
  (user.value?.roles ?? []).includes('kepala_sekolah'),
);
const isAdmin = computed(() => (user.value?.roles ?? []).includes('admin'));

const { data, pending, refresh } = await useFetch<{
  requests: DeletionRequestItem[];
}>('/api/v1/user-deletion-requests', { key: 'user-deletion-requests' });

const requests = computed(() => data.value?.requests ?? []);

async function decide(req: DeletionRequestItem, decision: 'approved' | 'rejected') {
  const note =
    window.prompt(
      decision === 'approved'
        ? `Konfirmasi setujui & hapus permanen akun ${req.targetFullName} (${req.targetLoginId}). Catatan (opsional):`
        : `Alasan penolakan untuk ${req.targetFullName} (opsional):`,
    ) ?? undefined;

  if (decision === 'approved' && note === undefined) return;

  try {
    await $fetch(`/api/v1/user-deletion-requests/${req.id}/decide`, {
      method: 'POST',
      body: { decision, note },
    });
    toast.success(
      decision === 'approved'
        ? `Permohonan disetujui. Akun ${req.targetLoginId} dihapus permanen.`
        : `Permohonan penghapusan ${req.targetLoginId} ditolak.`,
    );
    await refresh();
  } catch {
    toast.error('Gagal memproses persetujuan penghapusan akun.');
  }
}

async function cancelReq(req: DeletionRequestItem) {
  try {
    await $fetch(`/api/v1/user-deletion-requests/${req.id}/cancel`, {
      method: 'POST',
    });
    toast.success('Permohonan penghapusan dibatalkan.');
    await refresh();
  } catch {
    toast.error('Gagal membatalkan permohonan.');
  }
}

function statusBadge(status: DeletionRequestItem['status']) {
  const map = {
    pending: { label: 'Menunggu Kepsek', cls: 'bg-amber-100 text-amber-800' },
    approved: { label: 'Disetujui & Dihapus', cls: 'bg-emerald-100 text-emerald-800' },
    rejected: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-700' },
    cancelled: { label: 'Dibatalkan', cls: 'bg-slate-100 text-slate-600' },
  };
  return map[status];
}

function summaryItems(s: RelatedDataSummary): string[] {
  const pairs: Array<[string, number]> = [
    ['Kelas', s.classEnrollments],
    ['Wali', s.guardianLinks],
    ['Wali Kelas', s.homeroomClasses],
    ['Mapel Ajar', s.teachingAssignments],
    ['Absensi', s.attendanceRecords],
    ['Surat Izin', s.attendanceExcuseFiles],
    ['Nilai', s.gradeEntries],
    ['Raport', s.reportCards],
  ];
  return pairs.filter(([, n]) => n > 0).map(([label, n]) => `${label}: ${n}`);
}
</script>

<template>
  <div class="ui-card overflow-hidden">
    <div class="border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
      <h2 class="text-sm font-semibold text-slate-900">
        Permohonan Penghapusan Akun (Persetujuan Kepala Sekolah)
      </h2>
      <p class="mt-0.5 text-xs text-slate-500">
        Setiap permohonan melampirkan ringkasan data terkait sebelum akun dihapus permanen.
      </p>
    </div>

    <div v-if="pending" class="p-6 text-center text-sm text-slate-500">
      Memuat permohonan...
    </div>

    <div v-else class="overflow-x-auto">
      <table class="ui-table">
        <thead>
          <tr>
            <th>Akun Target</th>
            <th>Alasan & Ringkasan Data Terkait</th>
            <th>Status</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!requests.length">
            <td colspan="4" class="py-8 text-center text-sm text-slate-500">
              Belum ada permohonan penghapusan akun.
            </td>
          </tr>
          <tr v-for="r in requests" :key="r.id">
            <td>
              <div class="font-medium text-slate-900">{{ r.targetFullName }}</div>
              <div class="font-mono text-xs text-slate-500">
                {{ r.targetLoginId }} · {{ r.targetUserType }}
              </div>
              <div v-if="r.requesterName" class="text-[11px] text-slate-400">
                Diajukan: {{ r.requesterName }}
              </div>
            </td>
            <td>
              <p class="text-sm text-slate-800">{{ r.reason }}</p>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                <span
                  v-for="pill in summaryItems(r.relatedDataSummary)"
                  :key="pill"
                  class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  {{ pill }}
                </span>
                <span
                  v-if="summaryItems(r.relatedDataSummary).length === 0"
                  class="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500"
                >
                  Tidak ada data akademik terkait
                </span>
              </div>
              <p v-if="r.decisionNote" class="mt-1 text-xs text-slate-500">
                Catatan Kepsek: {{ r.decisionNote }}
              </p>
            </td>
            <td>
              <span
                class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="statusBadge(r.status).cls"
              >
                {{ statusBadge(r.status).label }}
              </span>
              <div v-if="r.deciderName" class="mt-0.5 text-[11px] text-slate-500">
                Oleh: {{ r.deciderName }}
              </div>
            </td>
            <td class="space-x-2 whitespace-nowrap text-right text-xs">
              <button
                v-if="isKepalaSekolah && r.status === 'pending'"
                type="button"
                class="font-semibold text-emerald-700 hover:underline"
                @click="decide(r, 'approved')"
              >
                Setujui & Hapus
              </button>
              <button
                v-if="isKepalaSekolah && r.status === 'pending'"
                type="button"
                class="font-semibold text-rose-600 hover:underline"
                @click="decide(r, 'rejected')"
              >
                Tolak
              </button>
              <button
                v-if="isAdmin && r.status === 'pending'"
                type="button"
                class="font-medium text-slate-600 hover:underline"
                @click="cancelReq(r)"
              >
                Batalkan
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
