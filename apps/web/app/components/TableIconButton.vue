<script setup lang="ts">
export type TableIconVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const props = withDefaults(
  defineProps<{
    tooltip: string;
    ariaLabel?: string;
    variant?: TableIconVariant;
    disabled?: boolean;
  }>(),
  {
    ariaLabel: undefined,
    variant: 'neutral',
    disabled: false,
  },
);

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

const buttonRef = ref<HTMLButtonElement | null>(null);
const open = ref(false);
const coords = ref({ top: 0, left: 0, placement: 'top' as 'top' | 'bottom' });
let hideTimer: ReturnType<typeof setTimeout> | null = null;

const VARIANT_CLASSES: Record<TableIconVariant, string> = {
  neutral:
    'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900',
  primary:
    'border-[var(--brand-tint-border)] bg-[var(--brand-tint-soft)] text-[var(--brand-primary)] hover:bg-[var(--brand-tint)]',
  success:
    'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100',
  warning:
    'border-amber-200 bg-amber-50/70 text-amber-700 hover:border-amber-300 hover:bg-amber-100',
  danger:
    'border-red-200 bg-red-50/60 text-red-700 hover:border-red-300 hover:bg-red-100',
};

function clearHideTimer(): void {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function updatePosition(): void {
  const btn = buttonRef.value;
  if (!btn || typeof window === 'undefined') return;
  const rect = btn.getBoundingClientRect();
  const centerX = Math.min(Math.max(rect.left + rect.width / 2, 64), window.innerWidth - 64);
  const placeBelow = rect.top < 44;

  coords.value = {
    top: placeBelow ? rect.bottom + 8 : rect.top - 8,
    left: centerX,
    placement: placeBelow ? 'bottom' : 'top',
  };
}

function showTooltip(event?: Event): void {
  if (props.disabled) return;
  // Avoid lingering hover tooltips on touch taps (tablets/phones).
  if (event && 'pointerType' in event && (event as PointerEvent).pointerType === 'touch') {
    return;
  }
  clearHideTimer();
  updatePosition();
  open.value = true;
}

function scheduleHideTooltip(): void {
  clearHideTimer();
  // Short grace window allows pointer to move onto tooltip content (WCAG 1.4.13).
  hideTimer = setTimeout(() => {
    open.value = false;
  }, 80);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    open.value = false;
  }
}

onBeforeUnmount(() => {
  clearHideTimer();
});
</script>

<template>
  <button
    ref="buttonRef"
    type="button"
    :disabled="props.disabled"
    :aria-label="props.ariaLabel || props.tooltip"
    class="ui-icon-btn inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border shadow-2xs transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    :class="VARIANT_CLASSES[props.variant]"
    @pointerenter="showTooltip($event)"
    @pointerleave="scheduleHideTooltip"
    @focusin="showTooltip($event)"
    @focusout="scheduleHideTooltip"
    @keydown="handleKeydown"
    @click="emit('click', $event)"
  >
    <slot />
  </button>

  <ClientOnly>
    <Teleport to="body">
      <div
        v-if="open"
        aria-hidden="true"
        class="fixed z-50 max-w-56 -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-[11px] font-semibold leading-tight whitespace-nowrap text-white shadow-lg"
        :class="coords.placement === 'top' ? '-translate-y-full' : ''"
        :style="{ top: `${coords.top}px`, left: `${coords.left}px` }"
        @pointerenter="clearHideTimer"
        @pointerleave="scheduleHideTooltip"
      >
        {{ props.tooltip }}
      </div>
    </Teleport>
  </ClientOnly>
</template>
