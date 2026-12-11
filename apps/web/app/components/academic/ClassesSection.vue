<script setup lang="ts">
import type {
  AcademicYearItem,
  SchoolClassItem,
  StudentDirectoryItem,
  SubjectItem,
  TeacherOption,
} from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';
import { resolveSchoolLevelMeta } from '~/utils/school-levels';

const props = defineProps<{
  years: AcademicYearItem[];
  classes: SchoolClassItem[];
  subjects: SubjectItem[];
  teachers: TeacherOption[];
  students: StudentDirectoryItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const { tenant } = useTenant();
const toast = useToast();
const levelMeta = computed(() => resolveSchoolLevelMeta(tenant.value.levelCode));
const selectedYearId = ref(
  props.years.find((y) => y.isActive)?.id ?? props.years[0]?.id ?? '',
);
const className = ref('');
const gradeNumber = ref(levelMeta.value.defaultGrade);
const homeroomTeacherId = ref('');
const submitting = ref(false);
const errorMessage = ref('');
const managingClass = ref<SchoolClassItem | null>(null);
const managingRosterClass = ref<SchoolClassItem | null>(null);

watch(
  () => props.years,
  (next) => {
    if (!selectedYearId.value && next.length > 0) {
      selectedYearId.value = next.find((y) => y.isActive)?.id ?? next[0]!.id;
    }
  },
);

const filteredClasses = computed(() => {
  if (!selectedYearId.value) return props.classes;
  return props.classes.filter((c) => c.academicYearId === selectedYearId.value);
});

async function createClass(): Promise<void> {
  if (!selectedYearId.value) {
    errorMessage.value = 'Buat dan pilih tahun ajaran terlebih dahulu.';
    return;
  }
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/academic/classes', {
      method: 'POST',
      body: {
        academicYearId: selectedYearId.value,
        name: className.value,
        gradeNumber: gradeNumber.value,
        levelCode: tenant.value.levelCode,
        homeroomTeacherId: homeroomTeacherId.value || null,
      },
    });
    const createdClassName = className.value;
    className.value = '';
    emit('changed');
    toast.success('Kelas ditambahkan', `Kelas ${createdClassName} berhasil dibuat.`);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal membuat kelas.');
  } finally {
    submitting.value = false;
  }
}

async function updateHomeroom(c: SchoolClassItem, teacherId: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/academic/classes/${c.id}`, {
      method: 'PATCH',
      body: { homeroomTeacherId: teacherId || null },
    });
    emit('changed');
    toast.success('Wali kelas diperbarui', `Wali kelas untuk ${c.name} berhasil disimpan.`);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui wali kelas.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canEdit"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Kelas / Rombel</h2>
      <p class="mt-1 text-xs text-slate-500">
        Pilih tahun ajaran, tingkat kelas, dan wali kelas (opsional).
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createClass">
        <div>
          <label for="cls-year" class="block text-xs font-semibold text-slate-700">
            Tahun Ajaran
          </label>
          <UiSelect
            id="cls-year"
            v-model="selectedYearId"
            name="academicYearId"
            required
            class="mt-1"
          >
            <option value="" disabled>Pilih tahun ajaran...</option>
            <option v-for="y in props.years" :key="y.id" :value="y.id">
              {{ y.name }} {{ y.isActive ? '(Aktif)' : '' }}
            </option>
          </UiSelect>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="cls-name" class="block text-xs font-semibold text-slate-700">
              Nama Kelas
            </label>
            <input
              id="cls-name"
              v-model.trim="className"
              type="text"
              required
              placeholder="Contoh: 1A"
              class="ui-input mt-1"
            />
          </div>
          <div>
            <label for="cls-grade" class="block text-xs font-semibold text-slate-700">
              Tingkat ({{ levelMeta.gradeRangeLabel }})
            </label>
            <input
              id="cls-grade"
              v-model.number="gradeNumber"
              type="number"
              min="1"
              max="12"
              required
              class="ui-input tabular-nums mt-1"
            />
          </div>
        </div>

        <div>
          <label for="cls-homeroom" class="block text-xs font-semibold text-slate-700">
            Wali Kelas
          </label>
          <UiSelect
            id="cls-homeroom"
            v-model="homeroomTeacherId"
            name="homeroomTeacherId"
            class="mt-1"
          >
            <option value="">Belum ditetapkan</option>
            <option v-for="t in props.teachers" :key="t.id" :value="t.id">
              {{ t.fullName }} ({{ t.loginId }})
            </option>
          </UiSelect>
        </div>

        <button
          type="submit"
          :disabled="submitting || props.years.length === 0"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Tambah Kelas' }}
        </button>
      </form>
    </section>

    <section class="space-y-3" :class="props.canEdit ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div
        tabindex="0"
        role="region"
        aria-labelledby="classes-table-caption"
        class="ui-table-wrap"
      >
        <table class="ui-table ui-table-responsive">
          <caption id="classes-table-caption" class="visually-hidden">
            Daftar kelas dan wali kelas
          </caption>
          <thead>
            <tr>
              <th scope="col">Kelas</th>
              <th scope="col">Tingkat</th>
              <th scope="col">Wali Kelas</th>
              <th scope="col">Mapel</th>
              <th scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in filteredClasses" :key="c.id">
              <th scope="row">{{ c.name }}</th>
              <td data-label="Tingkat">
                <span class="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {{ c.levelCode }} · Kelas {{ c.gradeNumber }}
                </span>
              </td>
              <td data-label="Wali Kelas">
                <UiSelect
                  v-if="props.canEdit"
                  :model-value="c.homeroomTeacherId ?? ''"
                  :name="`homeroom-${c.id}`"
                  :aria-label="`Wali kelas ${c.name}`"
                  size="sm"
                  class="max-w-[13rem]"
                  @update:model-value="updateHomeroom(c, $event)"
                >
                  <option value="">Belum ditetapkan</option>
                  <option v-for="t in props.teachers" :key="t.id" :value="t.id">
                    {{ t.fullName }}
                  </option>
                </UiSelect>
                <span v-else class="text-xs text-slate-700">
                  {{ c.homeroomTeacherName ?? 'Belum ditetapkan' }}
                </span>
              </td>
              <td data-label="Mapel" class="tabular-nums text-xs font-medium text-slate-600">
                {{ c.subjectCount }} mapel
              </td>
              <td data-label="Aksi" class="text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <TableIconButton
                    tooltip="Atur Anggota Murid"
                    :aria-label="`Atur anggota murid untuk kelas ${c.name}`"
                    variant="neutral"
                    @click="managingRosterClass = c"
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
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </TableIconButton>

                  <TableIconButton
                    tooltip="Atur Mapel & Guru"
                    :aria-label="`Atur mapel dan guru untuk kelas ${c.name}`"
                    variant="primary"
                    @click="managingClass = c"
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
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                    </svg>
                  </TableIconButton>
                </div>
              </td>
            </tr>
            <tr v-if="filteredClasses.length === 0">
              <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada kelas untuk tahun ajaran yang dipilih.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AcademicClassSubjectsDialog
      v-if="managingClass"
      :school-class="managingClass"
      :subjects="props.subjects"
      :teachers="props.teachers"
      :can-edit="props.canEdit"
      @close="managingClass = null"
      @changed="emit('changed')"
    />

    <AcademicClassStudentsDialog
      v-if="managingRosterClass"
      :school-class="managingRosterClass"
      :students="props.students"
      :can-edit="props.canEdit"
      @close="managingRosterClass = null"
      @changed="emit('changed')"
    />
  </div>
</template>
