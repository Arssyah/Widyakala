<script setup lang="ts">
import type { TeacherDirectoryItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  teachers: TeacherDirectoryItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const toast = useToast();
const loginId = ref('');
const fullName = ref('');
const submitting = ref(false);
const errorMessage = ref('');
const editingTeacher = ref<TeacherDirectoryItem | null>(null);
const createdCreds = ref<{
  loginId: string;
  fullName: string;
  temporaryPassword: string;
} | null>(null);

async function createTeacher(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    const res = await $fetch<{
      teacher: TeacherDirectoryItem;
      temporaryPassword: string;
    }>('/api/v1/academic/teachers', {
      method: 'POST',
      body: {
        loginId: loginId.value,
        fullName: fullName.value,
      },
    });
    createdCreds.value = {
      loginId: res.teacher.loginId,
      fullName: res.teacher.fullName,
      temporaryPassword: res.temporaryPassword,
    };
    loginId.value = '';
    fullName.value = '';
    emit('changed');
    toast.success(
      'Guru ditambahkan',
      `${res.teacher.fullName} (${res.teacher.loginId}) berhasil dibuat.`,
    );
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah guru.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canEdit"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Guru</h2>
      <p class="mt-1 text-xs text-slate-500">
        Otomatis membuat akun guru dan siap dipilih sebagai wali kelas atau pengampu mapel.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <AdminTempPasswordBanner
        v-if="createdCreds"
        class="mt-3"
        title="Akun Guru Dibuat"
        :login-id="createdCreds.loginId"
        :full-name="createdCreds.fullName"
        :temporary-password="createdCreds.temporaryPassword"
        @close="createdCreds = null"
      />

      <form class="mt-4 space-y-3.5" @submit.prevent="createTeacher">
        <div>
          <label for="tch-id" class="block text-xs font-semibold text-slate-700">
            NIP / NUPTK / ID Guru
          </label>
          <input
            id="tch-id"
            v-model.trim="loginId"
            type="text"
            required
            placeholder="Contoh: GR-001"
            class="ui-input mt-1 font-mono uppercase"
          />
        </div>

        <div>
          <label for="tch-name" class="block text-xs font-semibold text-slate-700">
            Nama Lengkap Guru
          </label>
          <input
            id="tch-name"
            v-model.trim="fullName"
            type="text"
            required
            placeholder="Contoh: Siti Rahmawati, S.Pd"
            class="ui-input mt-1"
          />
        </div>

        <button
          type="submit"
          :disabled="submitting"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Tambah Guru' }}
        </button>
      </form>
    </section>

    <section :class="props.canEdit ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div
        tabindex="0"
        role="region"
        aria-labelledby="teachers-table-caption"
        class="ui-table-wrap"
      >
        <table class="ui-table ui-table-responsive">
          <caption id="teachers-table-caption" class="visually-hidden">
            Daftar guru terdaftar
          </caption>
          <thead>
            <tr>
              <th scope="col">ID Guru</th>
              <th scope="col">Nama Guru</th>
              <th scope="col">Wali Kelas</th>
              <th scope="col">Status</th>
              <th v-if="props.canEdit" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in props.teachers" :key="t.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ t.loginId }}
                </span>
              </th>
              <td data-label="Nama Guru" class="font-medium text-slate-900">
                {{ t.fullName }}
              </td>
              <td data-label="Wali Kelas" class="tabular-nums text-xs text-slate-600">
                {{ t.homeroomClassCount }} kelas
              </td>
              <td data-label="Status">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="
                    t.isActive
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  "
                >
                  {{ t.isActive ? 'Aktif' : 'Nonaktif' }}
                </span>
              </td>
              <td v-if="props.canEdit" data-label="Aksi" class="text-right">
                <TableIconButton
                  tooltip="Edit Guru"
                  :aria-label="`Edit data guru ${t.fullName}`"
                  @click="editingTeacher = t"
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
              </td>
            </tr>
            <tr v-if="props.teachers.length === 0">
              <td :colspan="props.canEdit ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada guru terdaftar.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AcademicTeacherEditDialog
      v-if="editingTeacher"
      :teacher="editingTeacher"
      @close="editingTeacher = null"
      @saved="emit('changed')"
    />
  </div>
</template>
