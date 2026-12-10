<script setup lang="ts">
import type {
  InventoryItemRecord,
  InventoryRoomItem,
  ItemCondition,
} from '~/types/inventory';
import { extractApiErrorMessage } from '~/types/auth';

const props = defineProps<{
  items: InventoryItemRecord[];
  rooms: InventoryRoomItem[];
  canManage: boolean;
  isAdmin: boolean;
}>();

const emit = defineEmits<{
  changed: [];
}>();

const code = ref('');
const name = ref('');
const category = ref('Umum');
const roomId = ref('');
const quantity = ref(1);
const minStock = ref(0);
const unit = ref('unit');
const condition = ref<ItemCondition>('baik');
const submitting = ref(false);
const errorMessage = ref('');

const CONDITION_LABELS: Record<ItemCondition, { text: string; cls: string }> = {
  baik: { text: 'Baik', cls: 'bg-emerald-50 text-emerald-800' },
  rusak_ringan: { text: 'Rusak Ringan', cls: 'bg-amber-50 text-amber-800' },
  rusak_berat: { text: 'Rusak Berat', cls: 'bg-red-50 text-red-700' },
};

async function createItem(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;
  try {
    await $fetch('/api/v1/inventory/items', {
      method: 'POST',
      body: {
        code: code.value,
        name: name.value,
        category: category.value || 'Umum',
        roomId: roomId.value || null,
        quantity: quantity.value,
        minStock: minStock.value,
        unit: unit.value || 'unit',
        condition: condition.value,
      },
    });
    code.value = '';
    name.value = '';
    quantity.value = 1;
    minStock.value = 0;
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menambah barang.');
  } finally {
    submitting.value = false;
  }
}

async function stepStock(item: InventoryItemRecord, delta: number): Promise<void> {
  const nextQty = Math.max(0, item.quantity + delta);
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/inventory/items/${item.id}/stock`, {
      method: 'PATCH',
      body: { quantity: nextQty },
    });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal memperbarui stok.');
  }
}

async function deleteItem(id: string): Promise<void> {
  errorMessage.value = '';
  try {
    await $fetch(`/api/v1/inventory/items/${id}`, { method: 'DELETE' });
    emit('changed');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(err, 'Gagal menghapus barang.');
  }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-12">
    <section
      v-if="props.canManage"
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4"
    >
      <h2 class="text-base font-bold text-slate-900">Tambah Barang Inventaris</h2>
      <p class="mt-1 text-xs text-slate-500">
        Catat barang sekolah beserta lokasi ruangan dan batas stok minimum.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
      >
        {{ errorMessage }}
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="createItem">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="itm-code" class="block text-xs font-semibold text-slate-700">Kode</label>
            <input id="itm-code" v-model.trim="code" type="text" required placeholder="BRG-001" class="ui-input mt-1 font-mono uppercase" />
          </div>
          <div>
            <label for="itm-cat" class="block text-xs font-semibold text-slate-700">Kategori</label>
            <input id="itm-cat" v-model.trim="category" type="text" placeholder="Elektronik" class="ui-input mt-1" />
          </div>
        </div>

        <div>
          <label for="itm-name" class="block text-xs font-semibold text-slate-700">Nama Barang</label>
          <input id="itm-name" v-model.trim="name" type="text" required placeholder="Proyektor LCD" class="ui-input mt-1" />
        </div>

        <div>
          <label for="itm-room" class="block text-xs font-semibold text-slate-700">Lokasi Ruangan</label>
          <select id="itm-room" v-model="roomId" name="roomId" class="ui-select mt-1">
            <option value="">Gudang / Umum</option>
            <option v-for="r in props.rooms" :key="r.id" :value="r.id">
              {{ r.code }} — {{ r.name }}
            </option>
          </select>
        </div>

        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label for="itm-qty" class="block text-xs font-semibold text-slate-700">Stok</label>
            <input id="itm-qty" v-model.number="quantity" type="number" min="0" required class="ui-input tabular-nums mt-1" />
          </div>
          <div>
            <label for="itm-min" class="block text-xs font-semibold text-slate-700">Min.</label>
            <input id="itm-min" v-model.number="minStock" type="number" min="0" class="ui-input tabular-nums mt-1" />
          </div>
          <div>
            <label for="itm-unit" class="block text-xs font-semibold text-slate-700">Satuan</label>
            <input id="itm-unit" v-model.trim="unit" type="text" placeholder="unit" class="ui-input mt-1" />
          </div>
        </div>

        <div>
          <label for="itm-cond" class="block text-xs font-semibold text-slate-700">Kondisi</label>
          <select id="itm-cond" v-model="condition" name="condition" class="ui-select mt-1">
            <option value="baik">Baik</option>
            <option value="rusak_ringan">Rusak Ringan</option>
            <option value="rusak_berat">Rusak Berat</option>
          </select>
        </div>

        <button type="submit" :disabled="submitting" class="ui-btn ui-btn-primary w-full">
          {{ submitting ? 'Menyimpan...' : 'Tambah Barang' }}
        </button>
      </form>
    </section>

    <section :class="props.canManage ? 'lg:col-span-8' : 'lg:col-span-12'">
      <div tabindex="0" role="region" aria-labelledby="items-table-caption" class="ui-table-wrap">
        <table class="ui-table ui-table-responsive">
          <caption id="items-table-caption" class="visually-hidden">Daftar barang dan stok inventaris</caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Barang & Lokasi</th>
              <th scope="col">Stok</th>
              <th scope="col">Kondisi</th>
              <th v-if="props.canManage" scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in props.items" :key="item.id">
              <th scope="row">
                <span class="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {{ item.code }}
                </span>
              </th>
              <td data-label="Barang">
                <div class="font-medium text-slate-900">{{ item.name }}</div>
                <div class="text-xs text-slate-500">
                  {{ item.category }} · {{ item.roomName ?? 'Gudang / Umum' }}
                </div>
              </td>
              <td data-label="Stok" class="tabular-nums text-xs">
                <span class="font-bold text-slate-900">{{ item.quantity }} {{ item.unit }}</span>
                <span
                  v-if="item.isLowStock"
                  class="ml-1.5 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700"
                >
                  Stok menipis
                </span>
              </td>
              <td data-label="Kondisi">
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="CONDITION_LABELS[item.condition].cls"
                >
                  {{ CONDITION_LABELS[item.condition].text }}
                </span>
              </td>
              <td v-if="props.canManage" data-label="Aksi" class="text-right">
                <div class="inline-flex items-center gap-1">
                  <button
                    type="button"
                    class="ui-btn ui-btn-secondary ui-btn-sm"
                    :aria-label="`Kurangi stok ${item.name}`"
                    @click="stepStock(item, -1)"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    class="ui-btn ui-btn-secondary ui-btn-sm"
                    :aria-label="`Tambah stok ${item.name}`"
                    @click="stepStock(item, 1)"
                  >
                    +1
                  </button>
                  <button
                    v-if="props.isAdmin"
                    type="button"
                    class="ui-btn ui-btn-danger ui-btn-sm"
                    :aria-label="`Hapus barang ${item.name}`"
                    @click="deleteItem(item.id)"
                  >
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="props.items.length === 0">
              <td :colspan="props.canManage ? 5 : 4" class="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada barang inventaris.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
