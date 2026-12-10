<script setup lang="ts">
const { tenant, fetchTenant } = useTenant();

await callOnce('tenant-info', () => fetchTenant());

useHead({
  titleTemplate: (titleChunk) =>
    titleChunk ? `${titleChunk} — ${tenant.value.name}` : tenant.value.name,
});

const brandStyle = computed(() => ({
  '--brand-primary': tenant.value.primaryColor || '#1d4ed8',
}));
</script>

<template>
  <div :style="brandStyle">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <AuthSplashOverlay />
    <ToastContainer />
  </div>
</template>
