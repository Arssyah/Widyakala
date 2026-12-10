<script setup lang="ts">
import { extractApiErrorMessage, resolveDefaultHomePath } from '~/types/auth';

useHead({ title: 'Ganti Password Wajib' });

const { tenant } = useTenant();
const { user, changePassword } = useAuth();
const toast = useToast();

const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const showPasswords = ref(false);
const submitting = ref(false);
const errorMessage = ref('');

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';

  if (newPassword.value.length < 8) {
    errorMessage.value = 'Password baru minimal 8 karakter.';
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi password baru tidak sama.';
    return;
  }

  submitting.value = true;
  try {
    await changePassword(currentPassword.value, newPassword.value);
    toast.success('Password diperbarui', 'Password baru Anda berhasil disimpan.');
    await navigateTo(resolveDefaultHomePath(user.value?.roles ?? []));
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(
      err,
      'Gagal mengganti password. Periksa kembali password saat ini.',
    );
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="mx-auto mt-6 max-w-md">
    <div class="rounded-3xl border border-amber-200/90 bg-white p-7 shadow-lg shadow-amber-900/5 sm:p-8">
      <div class="mb-6">
        <span
          class="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900"
        >
          <svg
            aria-hidden="true"
            class="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Keamanan Akun
        </span>
        <h1 class="mt-3 text-xl font-bold tracking-tight text-slate-900">
          Wajib Ganti Password Awal
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Akun Anda masih memakai password sementara. Buat password baru sebelum membuka aplikasi sekolah.
        </p>
      </div>

      <div
        v-if="errorMessage"
        role="alert"
        class="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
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
          <label for="currentPassword" class="block text-sm font-semibold text-slate-800">
            Password Saat Ini
          </label>
          <input
            id="currentPassword"
            v-model="currentPassword"
            name="currentPassword"
            :type="showPasswords ? 'text' : 'password'"
            autocomplete="current-password"
            enterkeyhint="next"
            required
            class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:text-sm"
          />
        </div>

        <div>
          <label for="newPassword" class="block text-sm font-semibold text-slate-800">
            Password Baru
          </label>
          <input
            id="newPassword"
            v-model="newPassword"
            name="newPassword"
            :type="showPasswords ? 'text' : 'password'"
            autocomplete="new-password"
            aria-describedby="new-password-hint"
            enterkeyhint="next"
            minlength="8"
            required
            class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:text-sm"
          />
          <p id="new-password-hint" class="mt-1 text-xs text-slate-500">
            Minimal 8 karakter, gunakan kombinasi huruf dan angka yang mudah Anda ingat.
          </p>
        </div>

        <div>
          <label for="confirmPassword" class="block text-sm font-semibold text-slate-800">
            Ulangi Password Baru
          </label>
          <input
            id="confirmPassword"
            v-model="confirmPassword"
            name="confirmPassword"
            :type="showPasswords ? 'text' : 'password'"
            autocomplete="new-password"
            enterkeyhint="done"
            minlength="8"
            required
            class="mt-1.5 min-h-11 w-full rounded-xl border border-slate-400/80 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:text-sm"
          />
        </div>

        <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
          <input v-model="showPasswords" type="checkbox" class="h-4 w-4 rounded border-slate-400" />
          <span>Tampilkan password</span>
        </label>

        <button
          type="submit"
          :disabled="submitting"
          class="min-h-11 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          :style="{ backgroundColor: tenant.primaryColor }"
        >
          {{ submitting ? 'Menyimpan...' : 'Simpan Password Baru' }}
        </button>
      </form>
    </div>
  </div>
</template>
