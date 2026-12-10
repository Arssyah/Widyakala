<script setup lang="ts">
import { extractApiErrorMessage, resolveDefaultHomePath } from '~/types/auth';

useHead({ title: 'Masuk' });

const { tenant } = useTenant();
const { login } = useAuth();
const { splash, runWithSplash } = useAuthSplash();

const loginIdInputRef = ref<HTMLInputElement | null>(null);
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

function focusLoginId(): void {
  nextTick(() => {
    loginIdInputRef.value?.focus();
  });
}

onMounted(() => {
  if (!splash.value.visible) {
    focusLoginId();
  }
});

// Focus after logout splash closes on SPA navigation to /login.
watch(
  () => splash.value.visible,
  (visible) => {
    if (!visible) {
      focusLoginId();
    }
  },
);

function handleLoginIdInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  loginId.value = input.value.toUpperCase();
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  submitting.value = true;

  try {
    const loggedUser = await login(loginId.value, password.value);
    const destination = loggedUser.mustChangePassword
      ? '/change-password'
      : resolveDefaultHomePath(loggedUser.roles);
    await runWithSplash({
      mode: 'login',
      accountName: loggedUser.fullName?.trim() || loggedUser.loginId,
      action: async () => {
        await navigateTo(destination);
      },
    });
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
  <div class="flex min-h-[calc(100dvh-4.5rem)] items-center justify-center py-4 sm:py-8">
    <div
      class="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-200/70 md:min-h-[32rem] md:grid-cols-12"
    >
      <section
        class="school-grid-bg relative flex flex-col justify-between p-7 text-white sm:p-9 md:col-span-5 lg:p-11"
        :style="{ backgroundColor: tenant.primaryColor }"
      >
        <div>
          <div class="flex flex-col items-start gap-4">
            <div
              class="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/95 p-2 shadow-lg ring-4 ring-white/20"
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
                class="text-2xl font-bold"
                :style="{ color: tenant.primaryColor }"
              >
                {{ tenant.name.slice(0, 2).toUpperCase() }}
              </span>
            </div>
            <div>
              <span
                class="inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Jenjang {{ tenant.levelCode }}
              </span>
              <h1 class="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {{ tenant.name }}
              </h1>
            </div>
          </div>

          <p class="mt-6 text-sm leading-relaxed text-white/90 sm:text-base">
            Satu akses terpadu untuk guru, wali kelas, staf, murid, dan wali murid dalam mengelola kegiatan sekolah.
          </p>
        </div>

        <div class="mt-8 space-y-3 border-t border-white/20 pt-6">
          <p class="text-xs font-semibold uppercase tracking-wider text-white/75">
            Layanan Sekolah
          </p>
          <ul class="space-y-2.5 text-sm text-white/95">
            <li
              v-for="item in SCHOOL_HIGHLIGHTS"
              :key="item"
              class="flex items-center gap-2.5"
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
          <div class="pt-3">
            <NuxtLink
              to="/school"
              class="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              Lihat Profil Sekolah, PPDB & Lowongan &rarr;
            </NuxtLink>
          </div>
        </div>
      </section>

      <section class="flex flex-col justify-center p-7 sm:p-9 md:col-span-7 lg:p-12">
        <div class="mb-7">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Satu Login Sekolah
          </p>
          <h2 class="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Masuk ke Portal
          </h2>
          <p class="mt-1.5 text-sm text-slate-600">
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
              ref="loginIdInputRef"
              :value="loginId"
              name="loginId"
              type="text"
              autofocus
              autocomplete="username"
              autocorrect="off"
              autocapitalize="characters"
              spellcheck="false"
              enterkeyhint="next"
              required
              placeholder="CONTOH: ADMIN, NIS, ATAU NOMOR INDUK"
              class="ui-input mt-1.5 min-h-12 font-mono text-base uppercase sm:text-sm"
              @input="handleLoginIdInput"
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
                class="ui-input min-h-12 pr-12 text-base sm:text-sm"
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
            class="ui-btn ui-btn-primary mt-2 min-h-12 w-full text-base sm:text-sm"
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
