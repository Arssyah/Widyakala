<script setup lang="ts">
import type { BookAcquisitionType, LibraryBookItem } from '~/types/library';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  books: LibraryBookItem[];
  canManage: boolean;
  canDelete: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const code = ref('');
const title = ref('');
const author = ref('');
const category = ref('Umum');
const acquisitionType = ref<BookAcquisitionType>('baru');
const totalCopies = ref(1);
const shelfLocation = ref('');
const submitting = ref(false);
const errorMessage = ref('');

async function createBook(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/library/books', {
      method: 'POST',
      body: {
        code: code.value,
        title: title.value,
        author: author.value || undefined,
        category: category.value || 'Umum',
        acquisitionType: acquisitionType.value,
        totalCopies: totalCopies.value,
        shelfLocation: shelfLocation.value || undefined,
      },
    });
    code.value = '';
    title.value = '';
    author.value = '';
    totalCopies.value = 1;
    shelfLocation.value = '';
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah buku.');
  } finally {
    submitting.value = false;
  }
}

async function deleteBook(id: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/library/books/${id}`, { method: 'DELETE' });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus buku.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canManage"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Buku Katalog</h2>
      <p class="mt-1 text-xs text-slate-500">
        Bedakan buku koleksi lama dan pengadaan baru.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createBook">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="bk-code" class="block text-xs font-semibold text-slate-700">Kode Buku</label>
            <input id="bk-code" v-model.trim="code" type="text" required placeholder="BK-001" class="ui-input mt-1 font-mono uppercase" />
          </div>
          <div>
            <label for="bk-acq" class="block text-xs font-semibold text-slate-700">Koleksi</label>
            <select id="bk-acq" v-model="acquisitionType" name="acquisitionType" class="ui-select mt-1">
              <option value="baru">Buku Baru</option>
              <option value="lama">Buku Lama</option>
            </select>
          </div>
        </div>

        <div>
          <label for="bk-title" class="block text-xs font-semibold text-slate-700">Judul Buku</label>
          <input id="bk-title" v-model.trim="title" type="text" required placeholder="Cerita Rakyat Nusantara" class="ui-input mt-1" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="bk-auth" class="block text-xs font-semibold text-slate-700">Penulis</label>
            <input id="bk-auth" v-model.trim="author" type="text" placeholder="Opsional" class="ui-input mt-1" />
          </div>
          <div>
            <label for="bk-cat" class="block text-xs font-semibold text-slate-700">Kategori</label>
            <input id="bk-cat" v-model.trim="category" type="text" class="ui-input mt-1" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="bk-qty" class="block text-xs font-semibold text-slate-700">Eksemplar</label>
            <input id="bk-qty" v-model.number="totalCopies" type="number" min="1" required class="ui-input tabular-nums mt-1" />
          </div>
          <div>
            <label for="bk-shelf" class="block text-xs font-semibold text-slate-700">Rak</label>
            <input id="bk-shelf" v-model.trim="shelfLocation" type="text" placeholder="Rak A-2" class="ui-input mt-1" />
          </div>
        </div>

        <button type="submit" :disabled="submitting" class="ui-btn ui-btn-primary w-full">
          {{ submitting ? 'Menyimpan...' : 'Tambah Buku' }}
        </button>
      </form>
    </section>

    <section :class="props.canManage ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div tabindex="0" role="region" aria-labelledby="books-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="books-table-caption" class="visually-hidden">Katalog buku perpustakaan</caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Judul & Penulis</th>
              <th scope="col">Koleksi</th>
              <th scope="col">Tersedia</th>
              <th v-if="props.canDelete" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in props.books" :key="b.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ b.code }}
                </span>
              </th>
              <td data-label="Judul">
                <div class="font-medium text-slate-900">{{ b.title }}</div>
                <div class="text-xs text-slate-500">
                  {{ b.author ?? 'Tanpa penulis' }} · {{ b.category }}{{ b.shelfLocation ? ` · ${b.shelfLocation}` : '' }}
                </div>
              </td>
              <td data-label="Koleksi">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
                  :class="b.acquisitionType === 'baru' ? 'bg-sky-50 text-sky-800' : 'bg-slate-100 text-slate-700'"
                >
                  {{ b.acquisitionType }}
                </span>
              </td>
              <td data-label="Tersedia" class="tabular-nums text-xs font-bold text-slate-800">
                {{ b.availableCopies }} / {{ b.totalCopies }}
              </td>
              <td v-if="props.canDelete" data-label="Aksi" class="text-right">
                <button
                  type="button"
                  class="ui-btn ui-btn-danger ui-btn-sm"
                  :aria-label="`Hapus buku ${b.title}`"
                  @click="deleteBook(b.id)"
                >
                  Hapus
                </button>
              </td>
            </tr>
            <tr v-if="props.books.length === 0">
              <td :colspan="props.canDelete ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada buku di katalog perpustakaan.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
