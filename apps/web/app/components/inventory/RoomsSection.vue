<script setup lang="ts">
import type { InventoryRoomItem } from '~/types/inventory';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  rooms: InventoryRoomItem[];
  canManage: boolean;
  isAdmin: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const code = ref('');
const name = ref('');
const capacity = ref(30);
const location = ref('');
const isRentable = ref(false);
const notes = ref('');
const submitting = ref(false);
const errorMessage = ref('');

async function createRoom(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/inventory/rooms', {
      method: 'POST',
      body: {
        code: code.value,
        name: name.value,
        capacity: capacity.value,
        location: location.value || undefined,
        isRentable: isRentable.value,
        notes: notes.value || undefined,
      },
    });
    code.value = '';
    name.value = '';
    location.value = '';
    notes.value = '';
    isRentable.value = false;
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah ruangan.');
  } finally {
    submitting.value = false;
  }
}

async function deleteRoom(id: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/inventory/rooms/${id}`, { method: 'DELETE' });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus ruangan.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canManage"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Ruangan</h2>
      <p class="mt-1 text-xs text-slate-500">
        Tandai ruangan yang dapat disewa untuk kegiatan/event.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createRoom">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="rm-code" class="block text-xs font-semibold text-slate-700">Kode</label>
            <input id="rm-code" v-model.trim="code" type="text" required placeholder="R-AULA" class="ui-input mt-1 font-mono uppercase" />
          </div>
          <div>
            <label for="rm-cap" class="block text-xs font-semibold text-slate-700">Kapasitas</label>
            <input id="rm-cap" v-model.number="capacity" type="number" min="0" class="ui-input tabular-nums mt-1" />
          </div>
        </div>

        <div>
          <label for="rm-name" class="block text-xs font-semibold text-slate-700">Nama Ruangan</label>
          <input id="rm-name" v-model.trim="name" type="text" required placeholder="Aula Utama" class="ui-input mt-1" />
        </div>

        <div>
          <label for="rm-loc" class="block text-xs font-semibold text-slate-700">Lokasi / Gedung</label>
          <input id="rm-loc" v-model.trim="location" type="text" placeholder="Gedung A Lt. 1" class="ui-input mt-1" />
        </div>

        <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
          <input v-model="isRentable" type="checkbox" class="h-4 w-4 rounded border-slate-400" />
          <span>Dapat disewa untuk event</span>
        </label>

        <button type="submit" :disabled="submitting" class="ui-btn ui-btn-primary w-full">
          {{ submitting ? 'Menyimpan...' : 'Tambah Ruangan' }}
        </button>
      </form>
    </section>

    <section :class="props.canManage ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div tabindex="0" role="region" aria-labelledby="rooms-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="rooms-table-caption" class="visually-hidden">Daftar ruangan sekolah</caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Ruangan</th>
              <th scope="col">Kapasitas</th>
              <th scope="col">Sewa Event</th>
              <th v-if="props.isAdmin" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in props.rooms" :key="r.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ r.code }}
                </span>
              </th>
              <td data-label="Ruangan">
                <div class="font-medium text-slate-900">{{ r.name }}</div>
                <div v-if="r.location" class="text-xs text-slate-500">{{ r.location }}</div>
              </td>
              <td data-label="Kapasitas" class="tabular-nums text-xs text-slate-600">
                {{ r.capacity }} orang
              </td>
              <td data-label="Sewa Event">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="r.isRentable ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'"
                >
                  {{ r.isRentable ? 'Tersedia disewa' : 'Internal' }}
                </span>
              </td>
              <td v-if="props.isAdmin" data-label="Aksi" class="text-right">
                <button
                  type="button"
                  class="ui-btn ui-btn-danger ui-btn-sm"
                  :aria-label="`Hapus ruangan ${r.name}`"
                  @click="deleteRoom(r.id)"
                >
                  Hapus
                </button>
              </td>
            </tr>
            <tr v-if="props.rooms.length === 0">
              <td :colspan="props.isAdmin ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada ruangan terdaftar.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
