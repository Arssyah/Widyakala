<script setup lang="ts">
import type {
  SchoolClassItem,
  StudentDirectoryItem,
  StudentGender,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  students: StudentDirectoryItem[];
  classes: SchoolClassItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const toast = useToast();
const loginId = ref('');
const fullName = ref('');
const birthDate = ref('');
const gender = ref<'' | StudentGender>('');
const classId = ref('');
const submitting = ref(false);
const errorMessage = ref('');
const createdCreds = ref<{
  loginId: string;
  fullName: string;
  temporaryPassword: string;
} | null>(null);

async function createStudent(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    const res = await $fetch<{
      student: StudentDirectoryItem;
      temporaryPassword: string;
    }>('/api/v1/academic/students', {
      method: 'POST',
      body: {
        loginId: loginId.value,
        fullName: fullName.value,
        birthDate: birthDate.value || undefined,
        gender: gender.value || undefined,
        classId: classId.value || undefined,
      },
    });
    createdCreds.value = {
      loginId: res.student.loginId,
      fullName: res.student.fullName,
      temporaryPassword: res.temporaryPassword,
    };
    loginId.value = '';
    fullName.value = '';
    birthDate.value = '';
    gender.value = '';
    classId.value = '';
    emit('changed');
    toast.success(
      'Murid ditambahkan',
      `${res.student.fullName} (${res.student.loginId}) berhasil dibuat.`,
    );
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah murid.');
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
      <h2 class="text-base font-bold text-slate-900">Tambah Murid</h2>
      <p class="mt-1 text-xs text-slate-500">
        NIS menjadi ID login murid. Data anak dijaga minimal.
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
        title="Akun Murid Dibuat"
        :login-id="createdCreds.loginId"
        :full-name="createdCreds.fullName"
        :temporary-password="createdCreds.temporaryPassword"
        @close="createdCreds = null"
      />

      <form class="mt-4 space-y-3.5" @submit.prevent="createStudent">
        <div>
          <label for="stu-nis" class="block text-xs font-semibold text-slate-700">
            NIS (ID Login)
          </label>
          <input
            id="stu-nis"
            v-model.trim="loginId"
            type="text"
            required
            placeholder="Contoh: 2026001"
            class="ui-input mt-1 font-mono uppercase"
          />
        </div>

        <div>
          <label for="stu-name" class="block text-xs font-semibold text-slate-700">
            Nama Lengkap Murid
          </label>
          <input
            id="stu-name"
            v-model.trim="fullName"
            type="text"
            required
            placeholder="Contoh: Aisyah Putri"
            class="ui-input mt-1"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="stu-gender" class="block text-xs font-semibold text-slate-700">
              Jenis Kelamin
            </label>
            <select
              id="stu-gender"
              v-model="gender"
              name="gender"
              class="ui-select mt-1"
            >
              <option value="">Opsional</option>
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
            </select>
          </div>

          <div>
            <label for="stu-birth" class="block text-xs font-semibold text-slate-700">
              Tanggal Lahir
            </label>
            <input
              id="stu-birth"
              v-model="birthDate"
              type="date"
              class="ui-input mt-1 text-xs"
            />
          </div>
        </div>

        <div>
          <label for="stu-class" class="block text-xs font-semibold text-slate-700">
            Kelas Awal (Opsional)
          </label>
          <select
            id="stu-class"
            v-model="classId"
            name="classId"
            class="ui-select mt-1"
          >
            <option value="">Belum ditempatkan</option>
            <option v-for="c in props.classes" :key="c.id" :value="c.id">
              {{ c.name }} ({{ c.academicYearName }})
            </option>
          </select>
        </div>

        <button
          type="submit"
          :disabled="submitting"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Tambah Murid' }}
        </button>
      </form>
    </section>

    <section :class="props.canEdit ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div
        tabindex="0"
        role="region"
        aria-labelledby="students-table-caption"
        class="ui-table-wrap"
      >
        <table class="ui-table ui-table-responsive">
          <caption id="students-table-caption" class="visually-hidden">
            Daftar murid terdaftar
          </caption>
          <thead>
            <tr>
              <th scope="col">NIS</th>
              <th scope="col">Nama Murid</th>
              <th scope="col">L/P</th>
              <th scope="col">Kelas Aktif</th>
              <th scope="col">Wali Terhubung</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in props.students" :key="s.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ s.loginId }}
                </span>
              </th>
              <td data-label="Nama Murid" class="font-medium text-slate-900">
                {{ s.fullName }}
              </td>
              <td data-label="L/P" class="text-xs text-slate-600">
                {{ s.gender ?? '—' }}
              </td>
              <td data-label="Kelas Aktif">
                <span
                  v-if="s.currentClassName"
                  class="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                >
                  {{ s.currentClassName }}
                </span>
                <span v-else class="text-xs text-slate-400">Belum masuk kelas</span>
              </td>
              <td data-label="Wali Terhubung" class="text-xs text-slate-600">
                <template v-if="s.guardians.length > 0">
                  <div v-for="g in s.guardians" :key="g.guardianId">
                    <span class="font-semibold text-slate-800">{{ g.fullName }}</span>
                    <span class="text-slate-500"> ({{ g.relation }} · {{ g.loginId }})</span>
                  </div>
                </template>
                <span v-else class="text-slate-400">Belum terhubung</span>
              </td>
            </tr>
            <tr v-if="props.students.length === 0">
              <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada murid terdaftar.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
