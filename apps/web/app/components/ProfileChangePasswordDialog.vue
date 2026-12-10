<script setup lang="ts">
import { extractApiErrorMessage } from '~/types/auth';

const emit = defineEmits<{
  close: [];
}>();

const { user, changePassword } = useAuth();
const toast = useToast();
const dialogRef = ref<HTMLDialogElement | null>(null);

const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const submitting = ref(false);
const errorMessage = ref('');

const usedCount = computed(() => user.value?.passwordChangeCount ?? 0);
const maxCount = computed(() => user.value?.maxPasswordChanges ?? 3);
const remainingCount = computed(() => Math.max(0, maxCount.value - usedCount.value));
const limitReached = computed(() => remainingCount.value === 0);

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

onMounted(() => {
  const dialog = dialogRef.value;
  if (!dialog) return;
  dialog.showModal();
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutsideDialog(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutsideDialog(e, dialog)) {
        dialog.close();
      }
    });
  }
});

async function handleSubmit(): Promise<void> {
  if (limitReached.value) return;
  errorMessage.value = '';

  if (newPassword.value.length < 10) {
    errorMessage.value = 'Password baru minimal 10 karakter.';
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi password baru tidak sama.';
    return;
  }

  submitting.value = true;
  try {
    await changePassword(currentPassword.value, newPassword.value);
    currentPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    dialogRef.value?.close();
    toast.success('Password diperbarui', 'Password akun Anda berhasil diperbarui.');
  } catch (err) {
    errorMessage.value = extractApiErrorMessage(
      err,
      'Gagal mengubah password. Periksa kembali password saat ini.',
    );
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    aria-labelledby="profile-change-password-title"
    class="m-auto max-h-[90vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    @close="emit('close')"
  >
    <div class="p-6 sm:p-7">
      <div class="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 id="profile-change-password-title" class="text-lg font-bold text-slate-900">
            Ubah Password
          </h1>
          <p class="mt-0.5 text-xs text-slate-500">
            Kuota ubah password mandiri:
            <strong class="tabular-nums text-slate-800">{{ usedCount }} / {{ maxCount }}</strong>
            (sisa {{ remainingCount }} kali)
          </p>
        </div>
        <button
          type="button"
          autofocus
          class="ui-btn ui-btn-ghost ui-btn-sm"
          @click="dialogRef?.close()"
        >
          Tutup
        </button>
      </div>

      <div
        v-if="limitReached"
        role="alert"
        class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
      >
        <p class="font-semibold">Batas ubah password mandiri sudah tercapai (3 kali).</p>
        <p class="mt-1">
          Silakan hubungi admin atau tata usaha sekolah jika perlu mereset password akun Anda.
        </p>
      </div>

      <template v-else>
        <div
          v-if="errorMessage"
          role="alert"
          class="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
        >
          {{ errorMessage }}
        </div>

        <form class="space-y-3.5" @submit.prevent="handleSubmit">
          <div>
            <label for="prof-cur-pass" class="block text-xs font-semibold text-slate-700">
              Password Saat Ini
            </label>
            <input
              id="prof-cur-pass"
              v-model="currentPassword"
              type="password"
              autocomplete="current-password"
              required
              class="ui-input mt-1"
            />
          </div>

          <div>
            <label for="prof-new-pass" class="block text-xs font-semibold text-slate-700">
              Password Baru (min. 10 karakter)
            </label>
            <input
              id="prof-new-pass"
              v-model="newPassword"
              type="password"
              autocomplete="new-password"
              minlength="10"
              required
              class="ui-input mt-1"
            />
          </div>

          <div>
            <label for="prof-conf-pass" class="block text-xs font-semibold text-slate-700">
              Ulangi Password Baru
            </label>
            <input
              id="prof-conf-pass"
              v-model="confirmPassword"
              type="password"
              autocomplete="new-password"
              minlength="10"
              required
              class="ui-input mt-1"
            />
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              class="ui-btn ui-btn-secondary ui-btn-sm"
              @click="dialogRef?.close()"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="submitting"
              class="ui-btn ui-btn-primary ui-btn-sm"
            >
              {{ submitting ? 'Menyimpan...' : 'Simpan Password' }}
            </button>
          </div>
        </form>
      </template>
    </div>
  </dialog>
</template>
