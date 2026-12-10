<script setup lang="ts">
import type { StudentDirectoryItem } from '~/types/academic';
import type { BookLoanItem, LibraryBookItem } from '~/types/library';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  books: LibraryBookItem[];
  loans: BookLoanItem[];
  students: StudentDirectoryItem[];
  canManage: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const availableBooks = computed(() => props.books.filter((b) => b.availableCopies > 0));
const bookId = ref('');
const borrowerUserId = ref('');
const dueOn = ref(
  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
);
const notes = ref('');
const submitting = ref(false);
const errorMessage = ref('');

async function borrowBook(): Promise<void> {
  if (!bookId.value || !borrowerUserId.value) return;
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/library/loans', {
      method: 'POST',
      body: {
        bookId: bookId.value,
        borrowerUserId: borrowerUserId.value,
        dueOn: dueOn.value,
        notes: notes.value || undefined,
      },
    });
    bookId.value = '';
    notes.value = '';
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mencatat peminjaman.');
  } finally {
    submitting.value = false;
  }
}

async function returnBook(id: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/library/loans/${id}/return`, { method: 'POST' });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mencatat pengembalian.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canManage"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Catat Peminjaman Buku</h2>
      <p class="mt-1 text-xs text-slate-500">
        Stok buku otomatis berkurang dan bertambah kembali saat buku dikembalikan.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="borrowBook">
        <div>
          <label for="ln-book" class="block text-xs font-semibold text-slate-700">Buku</label>
          <select id="ln-book" v-model="bookId" name="loanBookId" required class="ui-select mt-1">
            <option value="" disabled>Pilih buku tersedia...</option>
            <option v-for="b in availableBooks" :key="b.id" :value="b.id">
              {{ b.code }} — {{ b.title }} (sisa {{ b.availableCopies }})
            </option>
          </select>
        </div>

        <div>
          <label for="ln-stu" class="block text-xs font-semibold text-slate-700">Peminjam (Murid)</label>
          <select id="ln-stu" v-model="borrowerUserId" name="borrowerUserId" required class="ui-select mt-1">
            <option value="" disabled>Pilih murid...</option>
            <option v-for="s in props.students" :key="s.id" :value="s.id">
              {{ s.fullName }} ({{ s.loginId }})
            </option>
          </select>
        </div>

        <div>
          <label for="ln-due" class="block text-xs font-semibold text-slate-700">Jatuh Tempo</label>
          <input id="ln-due" v-model="dueOn" type="date" required class="ui-input mt-1 text-xs" />
        </div>

        <button
          type="submit"
          :disabled="submitting || availableBooks.length === 0"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Catat Pinjam' }}
        </button>
      </form>
    </section>

    <section :class="props.canManage ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div tabindex="0" role="region" aria-labelledby="loans-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="loans-table-caption" class="visually-hidden">Daftar peminjaman buku</caption>
          <thead>
            <tr>
              <th scope="col">Buku</th>
              <th scope="col">Peminjam</th>
              <th scope="col">Jatuh Tempo</th>
              <th scope="col">Status</th>
              <th v-if="props.canManage" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in props.loans" :key="l.id">
              <th scope="row">
                <div class="font-semibold text-slate-900">{{ l.bookTitle }}</div>
                <div class="font-mono text-xs font-normal text-slate-500">{{ l.bookCode }}</div>
              </th>
              <td data-label="Peminjam" class="text-xs">
                <div class="font-medium text-slate-800">{{ l.borrowerName }}</div>
                <div class="font-mono text-slate-500">{{ l.borrowerLoginId }}</div>
              </td>
              <td data-label="Jatuh Tempo" class="tabular-nums text-xs text-slate-600">
                <div>{{ l.dueOn }}</div>
                <span
                  v-if="l.isOverdue"
                  class="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700"
                >
                  Terlambat
                </span>
              </td>
              <td data-label="Status">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="l.status === 'returned' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'"
                >
                  {{ l.status === 'returned' ? `Kembali (${l.returnedOn})` : 'Dipinjam' }}
                </span>
              </td>
              <td v-if="props.canManage" data-label="Aksi" class="text-right">
                <button
                  v-if="l.status === 'borrowed'"
                  type="button"
                  class="ui-btn ui-btn-soft ui-btn-sm"
                  @click="returnBook(l.id)"
                >
                  Tandai Kembali
                </button>
              </td>
            </tr>
            <tr v-if="props.loans.length === 0">
              <td :colspan="props.canManage ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada transaksi peminjaman buku.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
