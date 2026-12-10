<script setup lang="ts">
import type { StudentDirectoryItem } from '~/types/academic';
import type { LibraryBookItem, ReadingLogItem } from '~/types/library';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  books: LibraryBookItem[];
  logs: ReadingLogItem[];
  students: StudentDirectoryItem[];
  canCreate: boolean;
  canDelete: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const studentId = ref('');
const bookId = ref('');
const bookTitle = ref('');
const readOn = ref(new Date().toISOString().slice(0, 10));
const summary = ref('');
const submitting = ref(false);
const errorMessage = ref('');

async function createLog(): Promise<void> {
  if (!studentId.value) return;
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/library/reading-logs', {
      method: 'POST',
      body: {
        studentId: studentId.value,
        bookId: bookId.value || null,
        bookTitle: bookTitle.value || undefined,
        readOn: readOn.value,
        summary: summary.value || undefined,
      },
    });
    bookId.value = '';
    bookTitle.value = '';
    summary.value = '';
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mencatat bacaan murid.');
  } finally {
    submitting.value = false;
  }
}

async function deleteLog(id: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/library/reading-logs/${id}`, { method: 'DELETE' });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus catatan bacaan.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canCreate"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Catat Bacaan Murid</h2>
      <p class="mt-1 text-xs text-slate-500">
        Aktivitas baca & pinjam otomatis menjadi pemisah peringkat raport bila nilai & alpa sama.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createLog">
        <div>
          <label for="rd-stu" class="block text-xs font-semibold text-slate-700">Murid</label>
          <select id="rd-stu" v-model="studentId" name="readingStudentId" required class="ui-select mt-1">
            <option value="" disabled>Pilih murid...</option>
            <option v-for="s in props.students" :key="s.id" :value="s.id">
              {{ s.fullName }} ({{ s.loginId }})
            </option>
          </select>
        </div>

        <div>
          <label for="rd-book" class="block text-xs font-semibold text-slate-700">Buku Katalog (Opsional)</label>
          <select id="rd-book" v-model="bookId" name="readingBookId" class="ui-select mt-1">
            <option value="">Tulis judul manual</option>
            <option v-for="b in props.books" :key="b.id" :value="b.id">
              {{ b.code }} — {{ b.title }}
            </option>
          </select>
        </div>

        <div v-if="!bookId">
          <label for="rd-title" class="block text-xs font-semibold text-slate-700">Judul Buku Manual</label>
          <input id="rd-title" v-model.trim="bookTitle" type="text" required placeholder="Judul buku yang dibaca" class="ui-input mt-1" />
        </div>

        <div>
          <label for="rd-date" class="block text-xs font-semibold text-slate-700">Tanggal Baca</label>
          <input id="rd-date" v-model="readOn" type="date" required class="ui-input mt-1 text-xs" />
        </div>

        <div>
          <label for="rd-sum" class="block text-xs font-semibold text-slate-700">Ringkasan Singkat (Opsional)</label>
          <input id="rd-sum" v-model.trim="summary" type="text" placeholder="Kesan / ringkasan murid" class="ui-input mt-1" />
        </div>

        <button type="submit" :disabled="submitting" class="ui-btn ui-btn-primary w-full">
          {{ submitting ? 'Menyimpan...' : 'Simpan Catatan Bacaan' }}
        </button>
      </form>
    </section>

    <section :class="props.canCreate ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div tabindex="0" role="region" aria-labelledby="reading-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="reading-table-caption" class="visually-hidden">Catatan bacaan murid</caption>
          <thead>
            <tr>
              <th scope="col">Murid</th>
              <th scope="col">Judul Buku</th>
              <th scope="col">Tanggal</th>
              <th v-if="props.canDelete" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in props.logs" :key="r.id">
              <th scope="row">
                <div class="font-semibold text-slate-900">{{ r.studentName }}</div>
                <div class="font-mono text-xs font-normal text-slate-500">{{ r.studentNis }}</div>
              </th>
              <td data-label="Buku">
                <div class="font-medium text-slate-900">{{ r.bookTitle }}</div>
                <div v-if="r.summary" class="text-xs text-slate-500">{{ r.summary }}</div>
              </td>
              <td data-label="Tanggal" class="tabular-nums text-xs text-slate-600">
                {{ r.readOn }}
              </td>
              <td v-if="props.canDelete" data-label="Aksi" class="text-right">
                <button
                  type="button"
                  class="ui-btn ui-btn-danger ui-btn-sm"
                  @click="deleteLog(r.id)"
                >
                  Hapus
                </button>
              </td>
            </tr>
            <tr v-if="props.logs.length === 0">
              <td :colspan="props.canDelete ? 4 : 3" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada catatan bacaan murid.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
