<script setup lang="ts">
import { extractApiErrorMessage } from '~/types/auth';

useHead({ title: 'Masuk' });

const { tenant } = useTenant();
const { login } = useAuth();

const loginId = ref('');
const password = ref('');
const showPassword = ref(false);
const submitting = ref(false);
const errorMessage = ref('');

const SCHOOL_HIGHLIGHTS = [
  'Raport, KKM & Peringkat Siswa',
  'Absensi Harian & Surat Izin Digital',
  'Perpustakaan, Inventaris & Persuratan',
];

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;

  try {
    const loggedUser = await login(loginId.value, password.value);
    if (loggedUser.mustChangePassword) {
      await navigateTo('/change-password');
    } else {
      await navigateTo('/');
    }
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(
      err,
      'Gagal masuk. Periksa kembali ID login dan password Anda.',
    );
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="mx-auto mt-4 max-w-4xl sm:mt-10">
    <div
      class="grid overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-slate-200/60 lg:grid-cols-12"
    >
      <section
        class="school-grid-bg relative flex flex-col justify-between p-7 text-white sm:p-9 lg:col-span-5"
        :style="{ backgroundColor: tenant.primaryColor }"
      >
        <div>
          <div class="flex items-center gap-3">
            <div class="rounded-2xl bg-white/95 p-1.5 shadow-sm">
              <img
                v-if="tenant.logoUrl"
                :src="tenant.logoUrl"
                :alt="tenant.name"
                class="h-10 w-10 rounded-xl object-contain"
              />
            </div>
            <div>
              <span
                class="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white"
              >
                Jenjang {{ tenant.levelCode }}
              </span>
              <h1 class="mt-1 text-xl font-bold tracking-tight text-white">
                {{ tenant.name }}
              </h1>
            </div>
          </div>

          <p class="mt-6 text-sm leading-relaxed text-white/90">
            Satu akses terpadu untuk guru, wali kelas, staf, murid, dan wali murid dalam mengelola kegiatan sekolah.
          </p>
        </div>

        <div class="mt-8 space-y-2.5 border-t border-white/20 pt-5">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-white/75">
            Layanan Sekolah
          </p>
          <ul class="space-y-2 text-xs text-white/95">
            <li
              v-for="item in SCHOOL_HIGHLIGHTS"
              :key="item"
              class="flex items-center gap-2"
            >
              <svg
                aria-hidden="true"
                class="h-4 w-4 shrink-0 text-white/85"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>
      </section>

      <section class="p-7 sm:p-10 lg:col-span-7">
        <div class="mb-6">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Satu Login Sekolah
          </p>
          <h2 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Masuk ke Portal
          </h2>
          <p class="mt-1 text-sm text-slate-600">
            Gunakan NIS, nomor induk guru/wali, atau ID admin sekolah.
          </p>
        </div>

        <div
          v-if="errorMessage"
          role="alert"
          class="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <svg
            aria-hidden="true"
            class="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
            <line x1="12" x2="12.01" y1="16" y2="16" />
          </svg>
          <span>{{ errorMessage }}</span>
        </div>

        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label for="loginId" class="block text-sm font-semibold text-slate-800">
              ID Login <span aria-hidden="true" class="text-red-600">*</span>
            </label>
            <input
              id="loginId"
              v-model.trim="loginId"
              name="loginId"
              type="text"
              autocomplete="username"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              enterkeyhint="next"
              required
              placeholder="Contoh: admin, NIS, atau nomor induk"
              class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:text-sm"
            />
          </div>

          <div>
            <label for="password" class="block text-sm font-semibold text-slate-800">
              Password <span aria-hidden="true" class="text-red-600">*</span>
            </label>
            <div class="relative mt-1.5">
              <input
                id="password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                enterkeyhint="done"
                required
                class="min-h-11 w-full rounded-xl border border-slate-400/80 bg-white py-2.5 pr-12 pl-3.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:text-sm"
              />
              <button
                type="button"
                :aria-pressed="showPassword"
                :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                class="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center rounded-r-xl text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
                @click="showPassword = !showPassword"
              >
                <svg
                  v-if="!showPassword"
                  aria-hidden="true"
                  class="h-4.5 w-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <svg
                  v-else
                  aria-hidden="true"
                  class="h-4.5 w-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                  <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                  <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                  <line x1="2" x2="22" y1="2" y2="22" />
                </svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            :disabled="submitting"
            class="mt-2 min-h-11 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
            :style="{ backgroundColor: tenant.primaryColor }"
          >
            {{ submitting ? 'Memproses...' : 'Masuk ke Portal' }}
          </button>

          <p class="pt-1 text-center text-xs text-slate-500">
            Lupa password? Hubungi admin atau tata usaha sekolah untuk reset akun.
          </p>
        </form>
      </section>
    </div>
  </div>
</template>
