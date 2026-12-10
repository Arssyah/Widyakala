<script setup lang="ts">
import type { ToastItem, ToastVariant } from '~/composables/useToast';

const { toasts, liveAnnouncement, dismiss } = useToast();

interface TimerEntry {
  timerId: ReturnType<typeof setTimeout> | null;
  startedAt: number;
  remainingMs: number;
  paused: boolean;
}

const timers = new Map<number, TimerEntry>();

const VARIANT_STYLES: Record<
  ToastVariant,
  { badge: string; bar: string; border: string }
> = {
  success: {
    badge: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80',
    bar: 'bg-emerald-500',
    border: 'border-emerald-200/70',
  },
  info: {
    badge: 'bg-blue-50 text-blue-600 ring-1 ring-blue-200/80',
    bar: 'bg-blue-500',
    border: 'border-blue-200/70',
  },
  warning: {
    badge: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/80',
    bar: 'bg-amber-500',
    border: 'border-amber-200/70',
  },
  error: {
    badge: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/80',
    bar: 'bg-rose-500',
    border: 'border-rose-200/70',
  },
};

function startTimer(item: ToastItem): void {
  if (timers.has(item.id) || item.durationMs <= 0) {
    return;
  }

  const entry: TimerEntry = {
    timerId: null,
    startedAt: Date.now(),
    remainingMs: item.durationMs,
    paused: false,
  };

  entry.timerId = setTimeout(() => {
    clearTimer(item.id);
    dismiss(item.id);
  }, item.durationMs);

  timers.set(item.id, entry);
}

function clearTimer(id: number): void {
  const entry = timers.get(id);
  if (entry?.timerId) {
    clearTimeout(entry.timerId);
  }
  timers.delete(id);
}

function pauseTimer(id: number): void {
  const entry = timers.get(id);
  if (!entry || entry.paused) {
    return;
  }
  if (entry.timerId) {
    clearTimeout(entry.timerId);
    entry.timerId = null;
  }
  const elapsed = Date.now() - entry.startedAt;
  entry.remainingMs = Math.max(400, entry.remainingMs - elapsed);
  entry.paused = true;
}

function resumeTimer(id: number): void {
  const entry = timers.get(id);
  if (!entry || !entry.paused) {
    return;
  }
  entry.paused = false;
  entry.startedAt = Date.now();
  entry.timerId = setTimeout(() => {
    clearTimer(id);
    dismiss(id);
  }, entry.remainingMs);
}

function handleManualDismiss(id: number): void {
  clearTimer(id);
  dismiss(id);
}

watch(
  toasts,
  (list) => {
    const activeIds = new Set(list.map((item) => item.id));
    for (const id of timers.keys()) {
      if (!activeIds.has(id)) {
        clearTimer(id);
      }
    }
    for (const item of list) {
      startTimer(item);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  for (const id of timers.keys()) {
    clearTimer(id);
  }
});
</script>

<template>
  <div>
    <!-- Pre-rendered live region fallback for browsers without document.ariaNotify() -->
    <div aria-live="polite" aria-atomic="true" class="visually-hidden">
      {{ liveAnnouncement }}
    </div>

    <div
      role="region"
      aria-label="Notifikasi"
      class="pointer-events-none fixed z-50 flex w-[min(23.5rem,calc(100vw-2rem))] flex-col gap-3"
      style="top: max(1rem, env(safe-area-inset-top, 0px)); right: max(1rem, env(safe-area-inset-right, 0px))"
    >
      <TransitionGroup name="ui-toast">
        <article
          v-for="item in toasts"
          :key="item.id"
          class="ui-toast-card pointer-events-auto relative overflow-hidden rounded-2xl border bg-white/95 shadow-xl shadow-slate-900/10 backdrop-blur-md"
          :class="VARIANT_STYLES[item.variant].border"
          @pointerenter="pauseTimer(item.id)"
          @pointerleave="resumeTimer(item.id)"
          @focusin="pauseTimer(item.id)"
          @focusout="resumeTimer(item.id)"
        >
          <div class="flex items-start gap-3.5 px-4 pt-3.5 pb-4">
            <div
              aria-hidden="true"
              class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              :class="VARIANT_STYLES[item.variant].badge"
            >
              <svg
                v-if="item.variant === 'success'"
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <svg
                v-else-if="item.variant === 'info'"
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" x2="12" y1="16" y2="12" />
                <line x1="12" x2="12.01" y1="8" y2="8" />
              </svg>
              <svg
                v-else-if="item.variant === 'warning'"
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" x2="12" y1="9" y2="13" />
                <line x1="12" x2="12.01" y1="17" y2="17" />
              </svg>
              <svg
                v-else
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" x2="9" y1="9" y2="15" />
                <line x1="9" x2="15" y1="9" y2="15" />
              </svg>
            </div>

            <div class="min-w-0 flex-1 pt-0.5">
              <p class="text-sm font-bold leading-snug text-slate-900">
                {{ item.title }}
              </p>
              <p
                v-if="item.message"
                class="mt-0.5 text-xs leading-relaxed text-slate-600"
              >
                {{ item.message }}
              </p>
            </div>

            <button
              type="button"
              aria-label="Tutup notifikasi"
              class="-mr-1 -mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              @click="handleManualDismiss(item.id)"
            >
              <svg
                aria-hidden="true"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <line x1="18" x2="6" y1="6" y2="18" />
                <line x1="6" x2="18" y1="6" y2="18" />
              </svg>
            </button>
          </div>

          <div aria-hidden="true" class="h-1 w-full bg-slate-100">
            <div
              class="ui-toast-progress h-full w-full"
              :class="VARIANT_STYLES[item.variant].bar"
              :style="{ animationDuration: `${item.durationMs}ms` }"
            />
          </div>
        </article>
      </TransitionGroup>
    </div>
  </div>
</template>
