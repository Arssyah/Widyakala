<script setup lang="ts">
const { tenant } = useTenant();
const { user } = useAuth();
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <NuxtLink to="/school" class="flex items-center gap-3">
          <img
            v-if="tenant?.logoUrl"
            :src="tenant.logoUrl"
            alt="Logo Sekolah"
            class="h-10 w-10 rounded-xl border border-slate-200 bg-white object-contain p-1"
          >
          <div
            v-else
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white"
          >
            {{ (tenant?.levelCode || 'SD').slice(0, 2) }}
          </div>
          <div>
            <p class="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              {{ tenant?.name || 'Profil Sekolah' }}
            </p>
            <p class="text-[11px] font-medium text-slate-500">
              Jenjang {{ tenant?.levelCode || 'SD' }} · Informasi Publik & PPDB
            </p>
          </div>
        </NuxtLink>

        <nav class="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <a href="#profil" class="hover:text-blue-600">Profil</a>
          <a href="#ppdb" class="hover:text-blue-600">PPDB Online</a>
          <a href="#lowongan" class="hover:text-blue-600">Lowongan Kerja</a>
        </nav>

        <NuxtLink
          :to="user ? '/' : '/login'"
          class="ui-btn-primary text-xs sm:text-sm"
        >
          {{ user ? 'Kembali ke Portal' : 'Masuk Portal' }}
        </NuxtLink>
      </div>
    </header>

    <main>
      <slot />
    </main>

    <footer class="mt-16 border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
      <p>&copy; {{ new Date().getFullYear() }} {{ tenant?.name || 'Sekolah' }}. Dikelola melalui Widyakala.</p>
    </footer>
  </div>
</template>
