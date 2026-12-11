<script setup lang="ts">
const { tenant } = useTenant();
useHead({
  title: 'Persetujuan Hapus Akun',
});
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-slate-900">
        Persetujuan Penghapusan Akun
      </h1>
      <p class="mt-1 text-sm text-slate-600">
        Kepala Sekolah meninjau ringkasan data terkait sebelum menyetujui penghapusan akun permanen.
      </p>
    </div>

    <AdminDeletionRequestsSection />
  </div>
</template>
