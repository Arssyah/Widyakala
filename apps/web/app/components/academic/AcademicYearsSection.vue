<script setup lang="ts">
import type { AcademicYearItem } from '~/types/academic';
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
const startsOn = ref('');
const endsOn = ref('');
const activate = ref(true);
const submitting = ref(false);
const errorMessage = ref('');

async function createYear(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/academic/years', {
      method: 'POST',
      body: {
        name: name.value,
        startsOn: startsOn.value,
        endsOn: endsOn.value,
        activate: activate.value,
      },
    });
    const createdName = name.value;
    name.value = '';
    startsOn.value = '';
    endsOn.value = '';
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
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Tahun Ajaran</h2>
      <p class="mt-1 text-xs text-slate-500">
        Semester Ganjil dan Genap dibuat otomatis.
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

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="ay-start" class="block text-xs font-semibold text-slate-700">
              Mulai
            </label>
            <input
              id="ay-start"
              v-model="startsOn"
              type="date"
              required
              class="ui-input mt-1 text-xs"
            />
          </div>
          <div>
            <label for="ay-end" class="block text-xs font-semibold text-slate-700">
              Selesai
            </label>
            <input
              id="ay-end"
              v-model="endsOn"
              type="date"
              required
              class="ui-input mt-1 text-xs"
            />
          </div>
        </div>

        <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
          <input v-model="activate" type="checkbox" class="h-4 w-4 rounded border-slate-400" />
          <span>Langsung jadikan tahun ajaran aktif</span>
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
      class="space-y-3"
      :class="props.canEdit ? 'lg:col-span-8' : 'lg:col-span-12'"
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
        class="rounded-2xl border bg-white p-5 shadow-xs"
        :class="year.isActive ? 'border-emerald-300 ring-1 ring-emerald-200/70' : 'border-slate-200'"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-base font-bold text-slate-900">{{ year.name }}</h3>
              <span
                v-if="year.isActive"
                class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
              >
                ● Tahun Aktif
              </span>
            </div>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ year.startsOn }} s/d {{ year.endsOn }}
            </p>
          </div>

          <button
            v-if="props.canEdit && !year.isActive"
            type="button"
            class="ui-btn ui-btn-secondary ui-btn-sm"
            :aria-label="`Aktifkan tahun ajaran ${year.name}`"
            @click="activateYear(year.id)"
          >
            Aktifkan Tahun Ini
          </button>
        </div>

        <div class="mt-4 flex flex-wrap gap-2.5 border-t border-slate-100 pt-3.5">
          <div
            v-for="sem in year.semesters"
            :key="sem.id"
            class="flex items-center gap-2.5 rounded-xl border px-3 py-1.5 text-xs"
            :class="
              sem.isActive
                ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                : 'border-slate-200 bg-slate-50/80 text-slate-700'
            "
          >
            <span>Semester {{ sem.name }}</span>
            <span
              v-if="sem.isActive"
              class="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
            >
              Aktif
            </span>
            <button
              v-else-if="props.canEdit"
              type="button"
              class="ui-btn ui-btn-secondary ui-btn-sm"
              :aria-label="`Aktifkan Semester ${sem.name} tahun ajaran ${year.name}`"
              @click="activateSemester(sem.id)"
            >
              Aktifkan
            </button>
          </div>
        </div>
      </article>
    </section>
  </div>
</template>
