<script setup lang="ts">
import type { AcademicYearItem, SemesterItem } from '~/types/academic';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  years: AcademicYearItem[];
  canEdit: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const toast = useToast();
const name = ref('');
const ganjilStartsOn = ref('');
const ganjilEndsOn = ref('');
const genapStartsOn = ref('');
const genapEndsOn = ref('');
const activate = ref(true);
const submitting = ref(false);
const errorMessage = ref('');
const editingYear = ref<AcademicYearItem | null>(null);

function nextDayIso(iso: string): string | null {
  if (!iso) return null;
  const parts = iso.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (!y || !m || !d) return null;
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().slice(0, 10);
}

const ganjilReady = computed(() => Boolean(ganjilStartsOn.value && ganjilEndsOn.value));

watch(ganjilStartsOn, (val) => {
  if (!val || (ganjilEndsOn.value && ganjilEndsOn.value <= val)) {
    ganjilEndsOn.value = '';
  }
});

watch(ganjilEndsOn, (val) => {
  if (!val || (genapStartsOn.value && genapStartsOn.value <= val)) {
    genapStartsOn.value = '';
  }
});

watch(genapStartsOn, (val) => {
  if (!val || (genapEndsOn.value && genapEndsOn.value <= val)) {
    genapEndsOn.value = '';
  }
});

const todayIso = computed(() =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()),
);

function formatDateId(iso: string | null): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function semesterBadge(sem: SemesterItem): { label: string; cls: string } {
  if (sem.isActive) {
    return { label: 'Aktif', cls: 'bg-emerald-100 text-emerald-800' };
  }
  if (!sem.startsOn || !sem.endsOn) {
    return { label: 'Tanggal belum diatur', cls: 'bg-amber-50 text-amber-800' };
  }
  if (todayIso.value < sem.startsOn) {
    return { label: 'Terjadwal', cls: 'bg-sky-50 text-sky-800' };
  }
  if (todayIso.value > sem.endsOn) {
    return { label: 'Selesai', cls: 'bg-slate-200/80 text-slate-700' };
  }
  return { label: 'Siap aktif', cls: 'bg-emerald-50 text-emerald-700' };
}

async function createYear(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/academic/years', {
      method: 'POST',
      body: {
        name: name.value,
        ganjilStartsOn: ganjilStartsOn.value,
        ganjilEndsOn: ganjilEndsOn.value,
        genapStartsOn: genapStartsOn.value,
        genapEndsOn: genapEndsOn.value,
        activate: activate.value,
      },
    });
    const createdName = name.value;
    name.value = '';
    ganjilStartsOn.value = '';
    ganjilEndsOn.value = '';
    genapStartsOn.value = '';
    genapEndsOn.value = '';
    emit('changed');
    toast.success('Tahun ajaran ditambahkan', `Tahun ajaran ${createdName} berhasil dibuat.`);
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah tahun ajaran.');
  } finally {
    submitting.value = false;
  }
}

async function activateYear(yearId: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/academic/years/${yearId}/activate`, { method: 'POST' });
    emit('changed');
    toast.success('Tahun ajaran diaktifkan', 'Periode tahun ajaran aktif berhasil diperbarui.');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mengaktifkan tahun ajaran.');
  }
}

async function activateSemester(semesterId: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/academic/semesters/${semesterId}/activate`, {
      method: 'POST',
    });
    emit('changed');
    toast.success('Semester diaktifkan', 'Semester aktif berhasil diperbarui.');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mengaktifkan semester.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canEdit"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Tahun Ajaran</h2>
      <p class="mt-1 text-xs text-slate-500">
        Rentang tahun ajaran otomatis mengikuti awal Semester Ganjil hingga akhir Semester Genap.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createYear">
        <div>
          <label for="ay-name" class="block text-xs font-semibold text-slate-700">
            Nama Tahun Ajaran
          </label>
          <input
            id="ay-name"
            v-model.trim="name"
            type="text"
            required
            placeholder="Contoh: 2026/2027"
            class="ui-input mt-1"
          />
        </div>

        <div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div>
            <p class="text-xs font-semibold text-slate-800">Semester Ganjil</p>
            <div class="mt-1.5 grid grid-cols-2 gap-3">
              <div>
                <label for="ay-ganjil-start" class="block text-[11px] font-medium text-slate-600">
                  Mulai
                </label>
                <UiDatePicker
                  id="ay-ganjil-start"
                  v-model="ganjilStartsOn"
                  size="sm"
                  required
                  class="mt-1"
                />
              </div>
              <div>
                <label for="ay-ganjil-end" class="block text-[11px] font-medium text-slate-600">
                  Selesai
                </label>
                <UiDatePicker
                  id="ay-ganjil-end"
                  v-model="ganjilEndsOn"
                  size="sm"
                  :disabled="!ganjilStartsOn"
                  :min="nextDayIso(ganjilStartsOn)"
                  required
                  class="mt-1"
                />
              </div>
            </div>
          </div>

          <div class="border-t border-slate-200/80 pt-3">
            <div class="flex items-center justify-between gap-2">
              <p class="text-xs font-semibold text-slate-800">Semester Genap</p>
              <span v-if="!ganjilReady" class="text-[11px] text-slate-500">
                Isi Semester Ganjil dulu
              </span>
            </div>
            <div class="mt-1.5 grid grid-cols-2 gap-3">
              <div>
                <label for="ay-genap-start" class="block text-[11px] font-medium text-slate-600">
                  Mulai
                </label>
                <UiDatePicker
                  id="ay-genap-start"
                  v-model="genapStartsOn"
                  size="sm"
                  :disabled="!ganjilReady"
                  :min="nextDayIso(ganjilEndsOn)"
                  required
                  class="mt-1"
                />
              </div>
              <div>
                <label for="ay-genap-end" class="block text-[11px] font-medium text-slate-600">
                  Selesai
                </label>
                <UiDatePicker
                  id="ay-genap-end"
                  v-model="genapEndsOn"
                  size="sm"
                  :disabled="!ganjilReady || !genapStartsOn"
                  :min="nextDayIso(genapStartsOn)"
                  required
                  class="mt-1"
                />
              </div>
            </div>
          </div>
        </div>

        <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
          <input v-model="activate" type="checkbox" class="h-4 w-4 rounded border-slate-400" />
          <span>Aktifkan jika belum masuk jadwal otomatis</span>
        </label>

        <button
          type="submit"
          :disabled="submitting"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Simpan Tahun Ajaran' }}
        </button>
      </form>
    </section>

    <section
      class="space-y-4"
      :class="props.canEdit ? 'lg:col-span-7' : 'lg:col-span-12'"
    >
      <div
        v-if="props.years.length === 0"
        class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500"
      >
        Belum ada tahun ajaran. Tambahkan tahun ajaran pertama di formulir.
      </div>

      <article
        v-for="year in props.years"
        :key="year.id"
        class="rounded-2xl border bg-white p-5 shadow-xs transition-shadow"
        :class="year.isActive ? 'border-emerald-300 ring-1 ring-emerald-200/70' : 'border-slate-200'"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-lg font-bold tracking-tight text-slate-900">{{ year.name }}</h3>
              <span
                v-if="year.isActive"
                class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Tahun Aktif
              </span>
            </div>
            <p class="mt-1 text-xs font-medium text-slate-500">
              {{ formatDateId(year.startsOn) }} – {{ formatDateId(year.endsOn) }}
            </p>
          </div>

          <div v-if="props.canEdit" class="flex items-center gap-2">
            <button
              v-if="!year.isActive"
              type="button"
              class="ui-btn ui-btn-secondary ui-btn-sm"
              :aria-label="`Aktifkan tahun ajaran ${year.name}`"
              @click="activateYear(year.id)"
            >
              Aktifkan Tahun
            </button>
            <button
              type="button"
              class="ui-btn ui-btn-secondary ui-btn-sm inline-flex items-center gap-1.5"
              :aria-label="`Edit tahun ajaran ${year.name}`"
              @click="editingYear = year"
            >
              <svg
                class="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              <span>Edit</span>
            </button>
          </div>
        </div>

        <div class="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div
            v-for="sem in year.semesters"
            :key="sem.id"
            class="flex flex-col justify-between gap-2.5 rounded-xl border p-3.5"
            :class="
              sem.isActive
                ? 'border-emerald-300 bg-emerald-50/70'
                : 'border-slate-200 bg-slate-50/60'
            "
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <p
                  class="text-sm font-bold"
                  :class="sem.isActive ? 'text-emerald-950' : 'text-slate-900'"
                >
                  Semester {{ sem.name }}
                </p>
                <p class="mt-0.5 text-xs text-slate-600">
                  <template v-if="sem.startsOn && sem.endsOn">
                    {{ formatDateId(sem.startsOn) }} – {{ formatDateId(sem.endsOn) }}
                  </template>
                  <template v-else>
                    Jadwal belum diatur
                  </template>
                </p>
              </div>
              <span
                class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                :class="semesterBadge(sem).cls"
              >
                {{ semesterBadge(sem).label }}
              </span>
            </div>

            <div v-if="props.canEdit && !sem.isActive" class="flex justify-end">
              <button
                type="button"
                class="ui-btn ui-btn-secondary ui-btn-sm"
                :aria-label="`Aktifkan Semester ${sem.name} tahun ajaran ${year.name}`"
                @click="activateSemester(sem.id)"
              >
                Aktifkan
              </button>
            </div>
          </div>
        </div>
      </article>
    </section>

    <AcademicYearEditDialog
      v-if="editingYear"
      :year="editingYear"
      @close="editingYear = null"
      @saved="emit('changed')"
    />
  </div>
</template>
