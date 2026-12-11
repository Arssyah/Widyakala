<script setup lang="ts">
import type { SubjectItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  subjects: SubjectItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const { tenant } = useTenant();
const toast = useToast();
const code = ref('');
const name = ref('');
const levelCode = ref(tenant.value.levelCode || 'SD');
watch(
  () => tenant.value.levelCode,
  (next) => {
    if (next) {
      levelCode.value = next;
    }
  },
);
const submitting = ref(false);
const errorMessage = ref('');
const editingSubject = ref<SubjectItem | null>(null);

async function createSubject(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/academic/subjects', {
      method: 'POST',
      body: {
        code: code.value,
        name: name.value,
        levelCode: levelCode.value,
      },
    });
    const createdName = name.value;
    code.value = '';
    name.value = '';
    emit('changed');
    toast.success('Mata pelajaran ditambahkan', `${createdName} berhasil disimpan.`);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah mata pelajaran.');
  } finally {
    submitting.value = false;
  }
}

async function deleteSubject(id: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/academic/subjects/${id}`, { method: 'DELETE' });
    emit('changed');
    toast.success('Mata pelajaran dihapus', 'Data mata pelajaran master berhasil dihapus.');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus mata pelajaran.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canEdit"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Mata Pelajaran Master</h2>
      <p class="mt-1 text-xs text-slate-500">
        Guru hanya mengisi nilai dan KKM pada mata pelajaran master ini.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createSubject">
        <div>
          <label for="subj-code" class="block text-xs font-semibold text-slate-700">
            Kode Mapel
          </label>
          <input
            id="subj-code"
            v-model.trim="code"
            type="text"
            required
            placeholder="Contoh: MTK"
            class="ui-input mt-1 font-mono uppercase"
          />
        </div>

        <div>
          <label for="subj-name" class="block text-xs font-semibold text-slate-700">
            Nama Mata Pelajaran
          </label>
          <input
            id="subj-name"
            v-model.trim="name"
            type="text"
            required
            placeholder="Contoh: Matematika"
            class="ui-input mt-1"
          />
        </div>

        <div>
          <label for="subj-level" class="block text-xs font-semibold text-slate-700">
            Jenjang
          </label>
          <input
            id="subj-level"
            v-model.trim="levelCode"
            type="text"
            required
            class="ui-input mt-1 uppercase"
          />
        </div>

        <button
          type="submit"
          :disabled="submitting"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Tambah Mapel' }}
        </button>
      </form>
    </section>

    <section :class="props.canEdit ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div
        tabindex="0"
        role="region"
        aria-labelledby="subjects-table-caption"
        class="ui-table-wrap"
      >
        <table class="ui-table ui-table-responsive">
          <caption id="subjects-table-caption" class="visually-hidden">
            Daftar mata pelajaran master
          </caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Mata Pelajaran</th>
              <th scope="col">Jenjang</th>
              <th v-if="props.canEdit" scope="col" class="text-right">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in props.subjects" :key="s.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ s.code }}
                </span>
              </th>
              <td data-label="Mata Pelajaran" class="font-medium text-slate-900">
                {{ s.name }}
              </td>
              <td data-label="Jenjang">
                <span class="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {{ s.levelCode }}
                </span>
              </td>
              <td v-if="props.canEdit" data-label="Aksi" class="text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <TableIconButton
                    tooltip="Edit Mata Pelajaran"
                    :aria-label="`Edit mata pelajaran ${s.name}`"
                    @click="editingSubject = s"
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
                    tooltip="Hapus Mata Pelajaran"
                    :aria-label="`Hapus mata pelajaran ${s.name}`"
                    variant="danger"
                    @click="deleteSubject(s.id)"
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
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      <line x1="10" x2="10" y1="11" y2="17" />
                      <line x1="14" x2="14" y1="11" y2="17" />
                    </svg>
                  </TableIconButton>
                </div>
              </td>
            </tr>
            <tr v-if="props.subjects.length === 0">
              <td :colspan="props.canEdit ? 4 : 3" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada mata pelajaran master.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AcademicSubjectEditDialog
      v-if="editingSubject"
      :subject="editingSubject"
      @close="editingSubject = null"
      @saved="emit('changed')"
    />
  </div>
</template>
