<script setup lang="ts">
import type {
  GuardianDirectoryItem,
  StudentDirectoryItem,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  guardians: GuardianDirectoryItem[];
  students: StudentDirectoryItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const toast = useToast();
const fullName = ref('');
const phone = ref('');
const initialStudentId = ref('');
const relation = ref('Orang Tua');
const submitting = ref(false);
const errorMessage = ref('');

const linkGuardianId = ref('');
const linkStudentId = ref('');
const linkRelation = ref('Orang Tua');
const editingGuardian = ref<GuardianDirectoryItem | null>(null);

const activeCard = ref<{
  guardian: GuardianDirectoryItem;
  temporaryPassword: string;
} | null>(null);

async function createGuardian(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    const res = await $fetch<{
      guardian: GuardianDirectoryItem;
      temporaryPassword: string;
    }>('/api/v1/academic/guardians', {
      method: 'POST',
      body: {
        fullName: fullName.value,
        phone: phone.value || undefined,
        studentId: initialStudentId.value || undefined,
        relation: relation.value || 'Wali',
      },
    });
    activeCard.value = res;
    fullName.value = '';
    phone.value = '';
    initialStudentId.value = '';
    emit('changed');
    toast.success(
      'Wali murid ditambahkan',
      `${res.guardian.fullName} (${res.guardian.loginId}) berhasil dibuat.`,
    );
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal membuat akun wali.');
  } finally {
    submitting.value = false;
  }
}

async function linkStudent(): Promise<void> {
  if (!linkGuardianId.value || !linkStudentId.value) return;
  errorMessage.value = '';
  try {
    await $fetch('/api/v1/academic/student-guardians', {
      method: 'POST',
      body: {
        guardianId: linkGuardianId.value,
        studentId: linkStudentId.value,
        relation: linkRelation.value || 'Wali',
      },
    });
    linkStudentId.value = '';
    emit('changed');
    toast.success('Relasi wali dihubungkan', 'Murid berhasil dihubungkan ke akun wali.');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghubungkan wali.');
  }
}

async function unlinkStudent(studentId: string, guardianId: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/academic/student-guardians/${studentId}/${guardianId}`, {
      method: 'DELETE',
    });
    emit('changed');
    toast.success('Relasi wali diputus', 'Hubungan murid dan wali berhasil dilepas.');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memutus hubungan wali.');
  }
}

async function resetAndPrintCard(guardianId: string): Promise<void> {
  errorMessage.value = '';
  try {
    const res = await $fetch<{
      guardian: GuardianDirectoryItem;
      temporaryPassword: string;
    }>(`/api/v1/academic/guardians/${guardianId}/reset-card`, {
      method: 'POST',
    });
    activeCard.value = res;
    toast.success(
      'Kartu akun direset',
      `Password sementara baru untuk ${res.guardian.fullName} siap dicetak.`,
    );
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mereset kartu akun wali.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canEdit"
      class="space-y-5 lg:col-span-4"
    >
      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 class="text-base font-bold text-slate-900">Tambah Wali Murid</h2>
        <p class="mt-1 text-xs text-slate-500">
          ID login unik <span class="font-mono font-semibold">W-XXXXXX</span> dan kartu akun dibuat otomatis.
        </p>

        <div
          v-if="errorMessage"
          role="alert"
          class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          {{ errorMessage }}
        </div>

        <form class="mt-4 space-y-3.5" @submit.prevent="createGuardian">
          <div>
            <label for="grd-name" class="block text-xs font-semibold text-slate-700">
              Nama Lengkap Wali
            </label>
            <input
              id="grd-name"
              v-model.trim="fullName"
              type="text"
              required
              placeholder="Contoh: Ahmad Wijaya"
              class="ui-input mt-1"
            />
          </div>

          <div>
            <label for="grd-phone" class="block text-xs font-semibold text-slate-700">
              No. HP / WhatsApp (Opsional)
            </label>
            <input
              id="grd-phone"
              v-model.trim="phone"
              type="tel"
              placeholder="08xxxxxxxxxx"
              class="ui-input mt-1"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="grd-student" class="block text-xs font-semibold text-slate-700">
                Hubungkan Murid
              </label>
              <UiSelect
                id="grd-student"
                v-model="initialStudentId"
                name="studentId"
                class="mt-1"
              >
                <option value="">Nanti saja</option>
                <option v-for="s in props.students" :key="s.id" :value="s.id">
                  {{ s.fullName }} ({{ s.loginId }})
                </option>
              </UiSelect>
            </div>
            <div>
              <label for="grd-rel" class="block text-xs font-semibold text-slate-700">
                Hubungan
              </label>
              <input
                id="grd-rel"
                v-model.trim="relation"
                type="text"
                placeholder="Ayah / Ibu / Wali"
                class="ui-input mt-1"
              />
            </div>
          </div>

          <button
            type="submit"
            :disabled="submitting"
            class="ui-btn ui-btn-primary w-full"
          >
            {{ submitting ? 'Membuat Akun...' : 'Buat Akun & Kartu Wali' }}
          </button>
        </form>
      </div>

      <div
        v-if="props.guardians.length > 0 && props.students.length > 0"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h3 class="text-sm font-bold text-slate-900">Hubungkan Anak ke Wali</h3>
        <form class="mt-3 space-y-3" @submit.prevent="linkStudent">
          <div>
            <label for="lnk-grd" class="block text-xs font-semibold text-slate-700">Wali</label>
            <UiSelect id="lnk-grd" v-model="linkGuardianId" name="linkGuardianId" required class="mt-1">
              <option value="" disabled>Pilih wali...</option>
              <option v-for="g in props.guardians" :key="g.id" :value="g.id">
                {{ g.fullName }} ({{ g.loginId }})
              </option>
            </UiSelect>
          </div>
          <div>
            <label for="lnk-stu" class="block text-xs font-semibold text-slate-700">Murid</label>
            <UiSelect id="lnk-stu" v-model="linkStudentId" name="linkStudentId" required class="mt-1">
              <option value="" disabled>Pilih murid...</option>
              <option v-for="s in props.students" :key="s.id" :value="s.id">
                {{ s.fullName }} ({{ s.loginId }})
              </option>
            </UiSelect>
          </div>
          <div>
            <label for="lnk-rel" class="block text-xs font-semibold text-slate-700">Hubungan</label>
            <input id="lnk-rel" v-model.trim="linkRelation" type="text" class="ui-input mt-1" />
          </div>
          <button type="submit" class="ui-btn ui-btn-secondary w-full">
            Hubungkan Wali & Murid
          </button>
        </form>
      </div>
    </section>

    <section :class="props.canEdit ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div
        tabindex="0"
        role="region"
        aria-labelledby="guardians-table-caption"
        class="ui-table-wrap"
      >
        <table class="ui-table ui-table-responsive">
          <caption id="guardians-table-caption" class="visually-hidden">
            Daftar wali murid dan anak terhubung
          </caption>
          <thead>
            <tr>
              <th scope="col">ID Wali</th>
              <th scope="col">Nama Wali</th>
              <th scope="col">No. HP</th>
              <th scope="col">Murid Terhubung</th>
              <th v-if="props.canEdit" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in props.guardians" :key="g.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ g.loginId }}
                </span>
              </th>
              <td data-label="Nama Wali" class="font-medium text-slate-900">
                {{ g.fullName }}
              </td>
              <td data-label="No. HP" class="text-xs text-slate-600">
                {{ g.phone ?? '—' }}
              </td>
              <td data-label="Murid Terhubung" class="text-xs">
                <div v-if="g.students.length > 0" class="flex flex-wrap gap-1.5">
                  <span
                    v-for="s in g.students"
                    :key="s.studentId"
                    class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-slate-700"
                  >
                    <span>{{ s.fullName }} ({{ s.relation }})</span>
                    <button
                      v-if="props.canEdit"
                      type="button"
                      class="ml-0.5 text-slate-400 hover:text-red-600"
                      :aria-label="`Putus hubungan ${s.fullName} dari ${g.fullName}`"
                      @click="unlinkStudent(s.studentId, g.id)"
                    >
                      ×
                    </button>
                  </span>
                </div>
                <span v-else class="text-slate-400">Belum terhubung</span>
              </td>
              <td v-if="props.canEdit" data-label="Aksi" class="text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <TableIconButton
                    tooltip="Edit Wali"
                    :aria-label="`Edit data wali ${g.fullName}`"
                    @click="editingGuardian = g"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </TableIconButton>
                  <TableIconButton
                    tooltip="Reset Password & Cetak Kartu"
                    :aria-label="`Reset password dan cetak kartu akun wali ${g.fullName}`"
                    variant="primary"
                    @click="resetAndPrintCard(g.id)"
                  >
                    <svg
                      aria-hidden="true"
                      class="h-4 w-4"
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
                  </TableIconButton>
                </div>
              </td>
            </tr>
            <tr v-if="props.guardians.length === 0">
              <td :colspan="props.canEdit ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada wali murid terdaftar.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AcademicGuardianEditDialog
      v-if="editingGuardian"
      :guardian="editingGuardian"
      @close="editingGuardian = null"
      @saved="emit('changed')"
    />

    <AcademicGuardianAccountCardDialog
      v-if="activeCard"
      :guardian="activeCard.guardian"
      :temporary-password="activeCard.temporaryPassword"
      @close="activeCard = null"
    />
  </div>
</template>
