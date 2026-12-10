<script setup lang="ts">
import type {
  InventoryRoomItem,
  RoomRentalItem,
  RoomRentalStatus,
} from '~/types/inventory';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  rooms: InventoryRoomItem[];
  rentals: RoomRentalItem[];
  canCreate: boolean;
  canApprove: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const rentableRooms = computed(() => props.rooms.filter((r) => r.isRentable));
const roomId = ref('');
const eventName = ref('');
const renterName = ref('');
const renterContact = ref('');
const startsAt = ref('');
const endsAt = ref('');
const notes = ref('');
const submitting = ref(false);
const errorMessage = ref('');

watch(
  rentableRooms,
  (next) => {
    if (!roomId.value && next.length > 0) {
      roomId.value = next[0]!.id;
    }
  },
  { immediate: true },
);

const STATUS_BADGE: Record<RoomRentalStatus, { text: string; cls: string }> = {
  pending: { text: 'Menunggu', cls: 'bg-amber-50 text-amber-800' },
  approved: { text: 'Disetujui', cls: 'bg-emerald-50 text-emerald-800' },
  rejected: { text: 'Ditolak', cls: 'bg-red-50 text-red-700' },
  cancelled: { text: 'Dibatalkan', cls: 'bg-slate-100 text-slate-600' },
};

async function createRental(): Promise<void> {
  if (!roomId.value) return;
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/inventory/rentals', {
      method: 'POST',
      body: {
        roomId: roomId.value,
        eventName: eventName.value,
        renterName: renterName.value,
        renterContact: renterContact.value || undefined,
        startsAt: new Date(startsAt.value).toISOString(),
        endsAt: new Date(endsAt.value).toISOString(),
        notes: notes.value || undefined,
      },
    });
    eventName.value = '';
    renterName.value = '';
    renterContact.value = '';
    startsAt.value = '';
    endsAt.value = '';
    notes.value = '';
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mencatat sewa ruangan.');
  } finally {
    submitting.value = false;
  }
}

async function setStatus(id: string, status: RoomRentalStatus): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/inventory/rentals/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui status sewa.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canCreate"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Catat Sewa Ruangan Event</h2>
      <p class="mt-1 text-xs text-slate-500">
        Sistem otomatis menolak jadwal yang bentrok dengan acara yang sudah disetujui.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createRental">
        <div>
          <label for="rnt-room" class="block text-xs font-semibold text-slate-700">Ruangan</label>
          <select id="rnt-room" v-model="roomId" name="rentalRoomId" required class="ui-select mt-1">
            <option value="" disabled>Pilih ruangan...</option>
            <option v-for="r in rentableRooms" :key="r.id" :value="r.id">
              {{ r.code }} — {{ r.name }} (kap. {{ r.capacity }})
            </option>
          </select>
        </div>

        <div>
          <label for="rnt-evt" class="block text-xs font-semibold text-slate-700">Nama Event / Acara</label>
          <input id="rnt-evt" v-model.trim="eventName" type="text" required placeholder="Seminar Pendidikan" class="ui-input mt-1" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="rnt-who" class="block text-xs font-semibold text-slate-700">Penyewa</label>
            <input id="rnt-who" v-model.trim="renterName" type="text" required placeholder="Komite Sekolah" class="ui-input mt-1" />
          </div>
          <div>
            <label for="rnt-hp" class="block text-xs font-semibold text-slate-700">Kontak</label>
            <input id="rnt-hp" v-model.trim="renterContact" type="text" placeholder="08xxxxxxxx" class="ui-input mt-1" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="rnt-start" class="block text-xs font-semibold text-slate-700">Mulai</label>
            <input id="rnt-start" v-model="startsAt" type="datetime-local" required class="ui-input mt-1 text-xs" />
          </div>
          <div>
            <label for="rnt-end" class="block text-xs font-semibold text-slate-700">Selesai</label>
            <input id="rnt-end" v-model="endsAt" type="datetime-local" required class="ui-input mt-1 text-xs" />
          </div>
        </div>

        <button
          type="submit"
          :disabled="submitting || rentableRooms.length === 0"
          class="ui-btn ui-btn-primary w-full"
        >
          {{ submitting ? 'Menyimpan...' : 'Ajukan Sewa Ruangan' }}
        </button>
      </form>
    </section>

    <section :class="props.canCreate ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div tabindex="0" role="region" aria-labelledby="rentals-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="rentals-table-caption" class="visually-hidden">Daftar jadwal penyewaan ruangan</caption>
          <thead>
            <tr>
              <th scope="col">Event & Ruangan</th>
              <th scope="col">Penyewa</th>
              <th scope="col">Jadwal</th>
              <th scope="col">Status</th>
              <th v-if="props.canApprove" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in props.rentals" :key="r.id">
              <th scope="row">
                <div class="font-semibold text-slate-900">{{ r.eventName }}</div>
                <div class="text-xs font-normal text-slate-500">{{ r.roomCode }} · {{ r.roomName }}</div>
              </th>
              <td data-label="Penyewa" class="text-xs">
                <div class="font-medium text-slate-800">{{ r.renterName }}</div>
                <div v-if="r.renterContact" class="text-slate-500">{{ r.renterContact }}</div>
              </td>
              <td data-label="Jadwal" class="tabular-nums text-xs text-slate-600">
                <div>{{ new Date(r.startsAt).toLocaleString('id-ID') }}</div>
                <div class="text-slate-400">s/d {{ new Date(r.endsAt).toLocaleString('id-ID') }}</div>
              </td>
              <td data-label="Status">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="STATUS_BADGE[r.status].cls"
                >
                  {{ STATUS_BADGE[r.status].text }}
                </span>
              </td>
              <td v-if="props.canApprove" data-label="Aksi" class="text-right">
                <div class="inline-flex flex-wrap justify-end gap-1.5">
                  <button
                    v-if="r.status === 'pending'"
                    type="button"
                    class="ui-btn ui-btn-soft ui-btn-sm"
                    @click="setStatus(r.id, 'approved')"
                  >
                    Setujui
                  </button>
                  <button
                    v-if="r.status === 'pending'"
                    type="button"
                    class="ui-btn ui-btn-danger ui-btn-sm"
                    @click="setStatus(r.id, 'rejected')"
                  >
                    Tolak
                  </button>
                  <button
                    v-if="r.status === 'approved'"
                    type="button"
                    class="ui-btn ui-btn-secondary ui-btn-sm"
                    @click="setStatus(r.id, 'cancelled')"
                  >
                    Batalkan
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="props.rentals.length === 0">
              <td :colspan="props.canApprove ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada jadwal sewa ruangan.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
