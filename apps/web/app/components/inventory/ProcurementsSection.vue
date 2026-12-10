<script setup lang="ts">
import type { ProcurementItem, ProcurementStatus } from '~/types/inventory';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  items: ProcurementItem[];
  canApprove: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const itemName = ref('');
const category = ref('Umum');
const quantity = ref(1);
const unit = ref('unit');
const reason = ref('');
const submitting = ref(false);
const errorMessage = ref('');

const STATUS_BADGE: Record<ProcurementStatus, { text: string; cls: string }> = {
  pending: { text: 'Menunggu', cls: 'bg-amber-50 text-amber-800' },
  approved: { text: 'Disetujui', cls: 'bg-sky-50 text-sky-800' },
  rejected: { text: 'Ditolak', cls: 'bg-red-50 text-red-700' },
  fulfilled: { text: 'Terealisasi', cls: 'bg-emerald-50 text-emerald-800' },
};

async function submitRequest(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/inventory/procurements', {
      method: 'POST',
      body: {
        itemName: itemName.value,
        category: category.value || 'Umum',
        quantity: quantity.value,
        unit: unit.value || 'unit',
        reason: reason.value || undefined,
      },
    });
    itemName.value = '';
    quantity.value = 1;
    reason.value = '';
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal mengajukan kebutuhan barang.');
  } finally {
    submitting.value = false;
  }
}

async function setStatus(id: string, status: ProcurementStatus): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/inventory/procurements/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui status pengajuan.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
      <h2 class="text-base font-bold text-slate-900">Ajukan Kebutuhan Barang Baru</h2>
      <p class="mt-1 text-xs text-slate-500">
        Catat usulan pengadaan barang baru untuk disetujui admin / kepala sekolah.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="submitRequest">
        <div>
          <label for="pr-name" class="block text-xs font-semibold text-slate-700">Nama Barang</label>
          <input id="pr-name" v-model.trim="itemName" type="text" required placeholder="Papan Tulis Whiteboard" class="ui-input mt-1" />
        </div>

        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label for="pr-cat" class="block text-xs font-semibold text-slate-700">Kategori</label>
            <input id="pr-cat" v-model.trim="category" type="text" class="ui-input mt-1" />
          </div>
          <div>
            <label for="pr-qty" class="block text-xs font-semibold text-slate-700">Jumlah</label>
            <input id="pr-qty" v-model.number="quantity" type="number" min="1" required class="ui-input tabular-nums mt-1" />
          </div>
          <div>
            <label for="pr-unit" class="block text-xs font-semibold text-slate-700">Satuan</label>
            <input id="pr-unit" v-model.trim="unit" type="text" class="ui-input mt-1" />
          </div>
        </div>

        <div>
          <label for="pr-reason" class="block text-xs font-semibold text-slate-700">Alasan Kebutuhan</label>
          <input id="pr-reason" v-model.trim="reason" type="text" placeholder="Untuk kelas baru 1B" class="ui-input mt-1" />
        </div>

        <button type="submit" :disabled="submitting" class="ui-btn ui-btn-primary w-full">
          {{ submitting ? 'Mengirim...' : 'Kirim Pengajuan' }}
        </button>
      </form>
    </section>

    <section class="lg:col-span-8">
      <div tabindex="0" role="region" aria-labelledby="proc-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="proc-table-caption" class="visually-hidden">Daftar pengajuan kebutuhan barang baru</caption>
          <thead>
            <tr>
              <th scope="col">Barang</th>
              <th scope="col">Jumlah</th>
              <th scope="col">Status</th>
              <th v-if="props.canApprove" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in props.items" :key="p.id">
              <th scope="row">
                <div class="font-semibold text-slate-900">{{ p.itemName }}</div>
                <div class="text-xs font-normal text-slate-500">
                  {{ p.category }}{{ p.reason ? ` · ${p.reason}` : '' }}
                </div>
              </th>
              <td data-label="Jumlah" class="tabular-nums text-xs font-semibold text-slate-800">
                {{ p.quantity }} {{ p.unit }}
              </td>
              <td data-label="Status">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="STATUS_BADGE[p.status].cls"
                >
                  {{ STATUS_BADGE[p.status].text }}
                </span>
              </td>
              <td v-if="props.canApprove" data-label="Aksi" class="text-right">
                <div class="inline-flex flex-wrap justify-end gap-1.5">
                  <button
                    v-if="p.status === 'pending'"
                    type="button"
                    class="ui-btn ui-btn-soft ui-btn-sm"
                    @click="setStatus(p.id, 'approved')"
                  >
                    Setujui
                  </button>
                  <button
                    v-if="p.status === 'pending'"
                    type="button"
                    class="ui-btn ui-btn-danger ui-btn-sm"
                    @click="setStatus(p.id, 'rejected')"
                  >
                    Tolak
                  </button>
                  <button
                    v-if="p.status === 'approved'"
                    type="button"
                    class="ui-btn ui-btn-secondary ui-btn-sm"
                    @click="setStatus(p.id, 'fulfilled')"
                  >
                    Tandai Selesai
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="props.items.length === 0">
              <td :colspan="props.canApprove ? 4 : 3" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada pengajuan kebutuhan barang baru.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
