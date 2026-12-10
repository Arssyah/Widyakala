<script setup lang="ts">
const { tenant } = useTenant();
const { splash } = useAuthSplash();

const greetingText = computed(() =>
  splash.value.mode === 'logout' ? 'Sampai jumpa kembali,' : 'Selamat datang,',
);

const schoolInitials = computed(() => tenant.value.name.slice(0, 2).toUpperCase());
</script>

<template>
  <Transition name="auth-splash">
    <div
      v-if="splash.visible"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-busy="true"
      class="auth-splash-overlay school-grid-bg fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-6 text-white"
      :style="{ backgroundColor: tenant.primaryColor }"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.18),transparent_58%),linear-gradient(to_bottom,rgba(15,23,42,0.06),rgba(15,23,42,0.22))]"
      />

      <div class="auth-splash-content relative flex w-full max-w-xl flex-col items-center text-center">
        <div
          class="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/95 p-2.5 shadow-xl ring-4 ring-white/20 sm:h-24 sm:w-24"
        >
          <img
            v-if="tenant.logoUrl"
            :src="tenant.logoUrl"
            :alt="`Logo ${tenant.name}`"
            class="h-full w-full object-contain"
          />
          <span
            v-else
            aria-hidden="true"
            class="text-2xl font-bold sm:text-3xl"
            :style="{ color: tenant.primaryColor }"
          >
            {{ schoolInitials }}
          </span>
        </div>

        <span
          class="mt-6 inline-block rounded-full bg-white/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-white/95"
        >
          Jenjang {{ tenant.levelCode }}
        </span>

        <h2
          class="mt-3 text-3xl font-bold tracking-tight text-white drop-shadow-xs sm:text-4xl"
        >
          {{ tenant.name }}
        </h2>

        <div aria-hidden="true" class="mt-6 h-px w-16 bg-white/35" />

        <p class="mt-5 text-base font-medium text-white/90 sm:text-lg">
          {{ greetingText }}
        </p>

        <p
          v-if="splash.accountName"
          class="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl"
        >
          {{ splash.accountName }}
        </p>

        <div
          aria-hidden="true"
          class="mt-8 h-1 w-36 overflow-hidden rounded-full bg-white/25"
        >
          <div class="auth-splash-progress h-full w-full rounded-full bg-white/90" />
        </div>
      </div>
    </div>
  </Transition>
</template>
