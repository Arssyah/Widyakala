<script setup lang="ts">
const props = defineProps<{
  loginId: string;
  fullName: string;
  temporaryPassword: string;
  title: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const copied = ref(false);

async function copyPassword(): Promise<void> {
  if (!navigator.clipboard) {
    return;
  }
  await navigator.clipboard.writeText(props.temporaryPassword);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
}
</script>

<template>
  <div
    role="status"
    class="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 shadow-xs"
  >
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="flex items-center gap-1.5 text-sm font-bold">
          <svg
            aria-hidden="true"
            class="h-4 w-4 text-emerald-700"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <span>{{ title }}</span>
        </p>
        <p class="mt-1 text-sm">
          Berikan kredensial berikut kepada
          <span class="font-semibold">{{ fullName }}</span>
          (ID Login:
          <code class="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-semibold">{{ loginId }}</code>).
          Password ini hanya ditampilkan satu kali.
        </p>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <code
            class="rounded-xl border border-emerald-300 bg-white px-3.5 py-2 font-mono text-sm font-bold tracking-wider"
          >
            {{ temporaryPassword }}
          </code>
          <button
            type="button"
            class="min-h-9 rounded-xl border border-emerald-400 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            @click="copyPassword"
          >
            {{ copied ? 'Tersalin' : 'Salin Password' }}
          </button>
        </div>
      </div>

      <button
        type="button"
        class="min-h-8 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        @click="emit('close')"
      >
        Tutup
      </button>
    </div>
  </div>
</template>
