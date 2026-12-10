<script setup lang="ts">
import type {
  InventoryItemRecord,
  InventoryRoomItem,
  ProcurementItem,
  RoomRentalItem,
} from '~/types/inventory';
import { extractApiErrorMessage } from '~/types/auth';

useHead({ title: 'Inventaris & Sewa Ruangan' });

const { user } = useAuth();
const route = useRoute();
const roles = computed(() => user.value?.roles ?? []);
const isAdmin = computed(() => roles.value.includes('admin'));
const canManage = computed(() =>
  roles.value.some((r) => ['admin', 'staff'].includes(r)),
);
const canApprove = computed(() =>
  roles.value.some((r) => ['admin', 'kepala_sekolah'].includes(r)),
);

type InvTab = 'rooms' | 'items' | 'procurements' | 'rentals';
function resolveTab(raw: unknown): InvTab {
  if (raw === 'rooms' || raw === 'items' || raw === 'procurements' || raw === 'rentals') {
    return raw;
  }
  return 'items';
}

const activeTab = ref<InvTab>(resolveTab(route.query.tab));
watch(
  () => route.query.tab,
  (next) => {
    if (next !== undefined) activeTab.value = resolveTab(next);
  },
);

const rooms = ref<InventoryRoomItem[]>([]);
const items = ref<InventoryItemRecord[]>([]);
const procurements = ref<ProcurementItem[]>([]);
const rentals = ref<RoomRentalItem[]>([]);
const loading = ref(true);
const loadError = ref('');

async function loadAll(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    const [roomsRes, itemsRes, procRes, rentRes] = await Promise.all([
      $fetch<{ rooms: InventoryRoomItem[] }>('/api/v1/inventory/rooms'),
      $fetch<{ items: InventoryItemRecord[] }>('/api/v1/inventory/items'),
      $fetch<{ items: ProcurementItem[] }>('/api/v1/inventory/procurements'),
      $fetch<{ rentals: RoomRentalItem[] }>('/api/v1/inventory/rentals'),
    ]);
    rooms.value = roomsRes.rooms;
    items.value = itemsRes.items;
    procurements.value = procRes.items;
    rentals.value = rentRes.rentals;
  } catch (err) {
    loadError.value = extractApiErrorMessage(err, 'Gagal memuat modul inventaris.');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadAll();
});
</script>

<template>
  <div class="space-y-5">
    <section class="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <span
          class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style="background-color: var(--brand-tint); color: var(--brand-primary)"
        >
          Tahap 3 · Sarana & Prasarana
        </span>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Inventaris & Sewa Ruangan
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Kelola ruangan, stok barang sekolah, pengajuan kebutuhan barang baru, dan jadwal sewa ruangan untuk event.
        </p>
      </div>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      {{ loadError }}
    </div>

    <template v-else>
      <div class="ui-tabs" role="group" aria-label="Bagian modul inventaris">
        <button type="button" :aria-pressed="activeTab === 'items'" class="ui-tab" @click="activeTab = 'items'">
          <span>Stok Barang</span>
          <span class="ui-tab-count">{{ items.length }}</span>
        </button>
        <button type="button" :aria-pressed="activeTab === 'rooms'" class="ui-tab" @click="activeTab = 'rooms'">
          <span>Ruangan</span>
          <span class="ui-tab-count">{{ rooms.length }}</span>
        </button>
        <button type="button" :aria-pressed="activeTab === 'procurements'" class="ui-tab" @click="activeTab = 'procurements'">
          <span>Kebutuhan Barang</span>
          <span class="ui-tab-count">{{ procurements.length }}</span>
        </button>
        <button type="button" :aria-pressed="activeTab === 'rentals'" class="ui-tab" @click="activeTab = 'rentals'">
          <span>Sewa Ruangan</span>
          <span class="ui-tab-count">{{ rentals.length }}</span>
        </button>
      </div>

      <div
        v-if="loading"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
      >
        Memuat data inventaris...
      </div>

      <InventoryItemsSection
        v-else-if="activeTab === 'items'"
        :items="items"
        :rooms="rooms"
        :can-manage="canManage"
        :is-admin="isAdmin"
        @changed="loadAll"
      />
      <InventoryRoomsSection
        v-else-if="activeTab === 'rooms'"
        :rooms="rooms"
        :can-manage="canManage"
        :is-admin="isAdmin"
        @changed="loadAll"
      />
      <InventoryProcurementsSection
        v-else-if="activeTab === 'procurements'"
        :items="procurements"
        :can-approve="canApprove"
        @changed="loadAll"
      />
      <InventoryRentalsSection
        v-else
        :rooms="rooms"
        :rentals="rentals"
        :can-create="canManage"
        :can-approve="canApprove"
        @changed="loadAll"
      />
    </template>
  </div>
</template>
