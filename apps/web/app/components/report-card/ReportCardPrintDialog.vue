<script setup lang="ts">
import type {
  ReportCardSnapshot,
  ReportCardStatus,
  ReportPeriod,
} from '~/types/report-card';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  semesterId: string;
  studentId: string;
  period: ReportPeriod;
}>();

const emit = defineEmits<{
  close: [];
}>();

const { tenant } = useTenant();
const dialogRef = ref<HTMLDialogElement | null>(null);
const loading = ref(true);
const errorMessage = ref('');
const status = ref<ReportCardStatus>('draft');
const snapshot = ref<ReportCardSnapshot | null>(null);

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

onMounted(async () => {
  const dialog = dialogRef.value;
  if (dialog) {
    dialog.showModal();
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutsideDialog(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutsideDialog(e, dialog)) {
          dialog.close();
        }
      });
    }
  }
  try {
    const res = await $fetch<{ status: ReportCardStatus; snapshot: ReportCardSnapshot }>(
      `/api/v1/report-card/student/${props.studentId}`,
      { query: { semesterId: props.semesterId, period: props.period } },
    );
    status.value = res.status;
    snapshot.value = res.snapshot;
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memuat raport murid.');
  } finally {
    loading.value = false;
  }
});

function printReport(): void {
  window.print();
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="rc-print-title"
    class="ui-modal w-[min(48rem,calc(100vw-2rem))]"
    @close="emit('close')"
  >
    <header class="ui-modal-header print:hidden">
      <div class="flex items-start gap-3">
        <div aria-hidden="true" class="ui-modal-icon">
          <svg
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect width="12" height="8" x="6" y="14" />
          </svg>
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 id="rc-print-title" class="text-base font-bold text-slate-900 sm:text-lg">
              Pratinjau & Cetak Raport
            </h1>
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
              :class="status === 'final' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'"
            >
              {{ status === 'final' ? 'Final (Snapshot)' : 'Draft' }}
            </span>
          </div>
          <p class="mt-0.5 text-xs text-slate-500">
            Periksa detail nilai, catatan wali kelas, dan tanda tangan sebelum mencetak.
          </p>
        </div>
      </div>

      <button
        type="button"
        autofocus
        aria-label="Tutup"
        title="Tutup"
        class="ui-modal-close"
        @click="dialogRef?.close()"
      >
        <svg
          aria-hidden="true"
          class="h-4.5 w-4.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="18" x2="6" y1="6" y2="18" />
          <line x1="6" x2="18" y1="6" y2="18" />
        </svg>
      </button>
    </header>

    <div class="ui-modal-body">

      <div v-if="loading" class="py-10 text-center text-sm text-slate-500">
        Memuat data raport...
      </div>

      <div
        v-else-if="errorMessage"
        role="alert"
        class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        {{ errorMessage }}
      </div>

      <article v-else-if="snapshot" class="space-y-6 rounded-2xl border border-slate-300 p-6">
        <header class="flex items-center gap-4 border-b-2 border-slate-800 pb-4">
          <img
            v-if="tenant.logoUrl"
            :src="tenant.logoUrl"
            :alt="`Logo ${tenant.name}`"
            class="h-14 w-14 object-contain"
          />
          <div>
            <h2 class="text-lg font-bold uppercase tracking-wide text-slate-900">
              {{ tenant.name }}
            </h2>
            <p class="text-xs font-semibold text-slate-600">
              LAPORAN HASIL BELAJAR ({{ snapshot.period === 'mid' ? 'TENGAH SEMESTER' : 'AKHIR SEMESTER' }})
            </p>
            <p class="text-xs text-slate-500">
              Tahun Ajaran {{ snapshot.academicYearName }} · Semester {{ snapshot.semesterName }}
            </p>
          </div>
        </header>

        <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm">
          <div>
            <dt class="text-slate-500">Nama Peserta Didik</dt>
            <dd class="font-bold text-slate-900">{{ snapshot.studentName }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">NIS</dt>
            <dd class="font-mono font-semibold text-slate-900">{{ snapshot.studentNis }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">Kelas</dt>
            <dd class="font-semibold text-slate-900">{{ snapshot.className }} (Tingkat {{ snapshot.gradeNumber }})</dd>
          </div>
          <div>
            <dt class="text-slate-500">Wali Kelas</dt>
            <dd class="font-semibold text-slate-900">{{ snapshot.homeroomTeacherName ?? '—' }}</dd>
          </div>
        </dl>

        <table class="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr class="border-y border-slate-300 bg-slate-50">
              <th class="px-3 py-2 font-bold">Mata Pelajaran</th>
              <th class="px-3 py-2 text-right font-bold">KKM</th>
              <th class="px-3 py-2 text-right font-bold">Nilai</th>
              <th class="px-3 py-2 font-bold">Status</th>
              <th class="px-3 py-2 font-bold">Catatan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <tr v-for="s in snapshot.subjects" :key="s.subjectId">
              <td class="px-3 py-2 font-medium">{{ s.subjectName }}</td>
              <td class="tabular-nums px-3 py-2 text-right">{{ s.kkm ?? '—' }}</td>
              <td class="tabular-nums px-3 py-2 text-right font-bold">{{ s.score ?? '—' }}</td>
              <td class="px-3 py-2 text-xs">
                {{ s.passed === null ? '—' : s.passed ? 'Tuntas' : 'Belum Tuntas' }}
              </td>
              <td class="px-3 py-2 text-xs text-slate-600">{{ s.descriptiveNote ?? '—' }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="border-t-2 border-slate-300 bg-slate-50 font-bold">
              <td colspan="2" class="px-3 py-2">Total / Rata-rata Nilai</td>
              <td class="tabular-nums px-3 py-2 text-right">{{ snapshot.totalScore }}</td>
              <td colspan="2" class="tabular-nums px-3 py-2 text-xs">
                Rata-rata: {{ snapshot.averageScore }}
              </td>
            </tr>
          </tfoot>
        </table>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="rounded-xl border border-slate-200 p-3.5 text-xs">
            <p class="font-bold text-slate-800">Rekap Ketidakhadiran</p>
            <ul class="mt-2 space-y-1 text-slate-700">
              <li class="flex justify-between"><span>Hadir</span><strong class="tabular-nums">{{ snapshot.attendance.hadir }} hari</strong></li>
              <li class="flex justify-between"><span>Sakit</span><strong class="tabular-nums">{{ snapshot.attendance.sakit }} hari</strong></li>
              <li class="flex justify-between"><span>Izin</span><strong class="tabular-nums">{{ snapshot.attendance.izin }} hari</strong></li>
              <li class="flex justify-between"><span>Alpa (Tanpa Keterangan)</span><strong class="tabular-nums">{{ snapshot.attendance.alpa }} hari</strong></li>
            </ul>
          </div>

          <div
            v-if="snapshot.showRanking"
            class="rounded-xl border border-slate-200 p-3.5 text-xs"
          >
            <p class="font-bold text-slate-800">Peringkat</p>
            <ul class="mt-2 space-y-1 text-slate-700">
              <li class="flex justify-between">
                <span>Peringkat Kelas {{ snapshot.className }}</span>
                <strong class="tabular-nums">{{ snapshot.classRank }} dari {{ snapshot.classTotal }}</strong>
              </li>
              <li class="flex justify-between">
                <span>Peringkat Tingkat {{ snapshot.gradeNumber }}</span>
                <strong class="tabular-nums">{{ snapshot.gradeRank }} dari {{ snapshot.gradeTotal }}</strong>
              </li>
            </ul>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 p-3.5 text-xs">
          <p class="font-bold text-slate-800">Catatan Wali Kelas</p>
          <p class="mt-1 whitespace-pre-line text-slate-700">
            {{ snapshot.homeroomNote || 'Terus tingkatkan semangat belajar dan kedisiplinan.' }}
          </p>
        </div>

        <footer class="grid grid-cols-2 gap-6 pt-6 text-center text-xs text-slate-700">
          <div>
            <p>Mengetahui,</p>
            <p class="font-semibold">Orang Tua / Wali Murid</p>
            <div class="mt-14 border-t border-slate-400 pt-1">( ................................ )</div>
          </div>
          <div>
            <p>Wali Kelas {{ snapshot.className }},</p>
            <p class="font-semibold">{{ snapshot.homeroomTeacherName ?? 'Wali Kelas' }}</p>
            <div class="mt-14 border-t border-slate-400 pt-1">
              {{ snapshot.homeroomTeacherName ?? '( ................................ )' }}
            </div>
          </div>
        </footer>
      </article>
    </div>

    <footer class="ui-modal-footer print:hidden">
      <button
        type="button"
        class="ui-btn ui-btn-secondary ui-btn-sm"
        @click="dialogRef?.close()"
      >
        Tutup
      </button>
      <button
        type="button"
        class="ui-btn ui-btn-primary ui-btn-sm"
        @click="printReport"
      >
        Cetak Raport
      </button>
    </footer>
  </dialog>
</template>
