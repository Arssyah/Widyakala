<script setup lang="ts">
import { Comment, Fragment, Text, type VNode } from 'vue';

export interface UiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null;
    options?: UiSelectOption[];
    id?: string;
    name?: string;
    ariaLabel?: string;
    placeholder?: string;
    size?: 'sm' | 'md';
    disabled?: boolean;
    required?: boolean;
  }>(),
  {
    modelValue: '',
    options: undefined,
    id: undefined,
    name: undefined,
    ariaLabel: undefined,
    placeholder: 'Pilih...',
    size: 'md',
    disabled: false,
    required: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();

const attrs = useAttrs();
const slots = useSlots();
const generatedId = useId();
const controlId = computed(() => props.id || `ui-select-${generatedId}`);
const listboxId = computed(() => `${controlId.value}-listbox`);

const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLDivElement | null>(null);
const isOpen = ref(false);
const activeIndex = ref(-1);
const menuStyle = ref<Record<string, string>>({});

function extractText(children: unknown): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children
      .map((child) => {
        if (typeof child === 'string' || typeof child === 'number') return String(child);
        if (child && typeof child === 'object' && 'type' in child) {
          const vn = child as VNode;
          if (vn.type === Comment) return '';
          if (vn.type === Text) return String(vn.children ?? '');
          return extractText(vn.children);
        }
        return '';
      })
      .join('');
  }
  return '';
}

function collectOptionsFromVNodes(vnodes: VNode[], target: UiSelectOption[]): void {
  for (const vnode of vnodes) {
    if (vnode.type === Comment) continue;
    if (vnode.type === Fragment && Array.isArray(vnode.children)) {
      collectOptionsFromVNodes(vnode.children as VNode[], target);
      continue;
    }
    if (vnode.type === 'option') {
      const p = (vnode.props ?? {}) as Record<string, unknown>;
      const rawVal = p.value ?? '';
      const rawDisabled = p.disabled;
      const disabled = rawDisabled === '' || rawDisabled === true || rawDisabled === 'disabled';
      const label = extractText(vnode.children).replace(/\s+/g, ' ').trim();
      target.push({
        value: String(rawVal),
        label: label || String(rawVal),
        disabled,
      });
    } else if (Array.isArray(vnode.children)) {
      collectOptionsFromVNodes(vnode.children as VNode[], target);
    }
  }
}

const resolvedOptions = computed<UiSelectOption[]>(() => {
  if (props.options) {
    return props.options;
  }
  const slotNodes = slots.default?.() ?? [];
  const collected: UiSelectOption[] = [];
  collectOptionsFromVNodes(slotNodes, collected);
  return collected;
});

const currentValue = computed(() =>
  props.modelValue === null || props.modelValue === undefined ? '' : String(props.modelValue),
);

const selectedOption = computed(() =>
  resolvedOptions.value.find((opt) => opt.value === currentValue.value) ?? null,
);

const displayLabel = computed(() => selectedOption.value?.label ?? props.placeholder);
const isPlaceholder = computed(() => !selectedOption.value || selectedOption.value.value === '');

function updateMenuPosition(): void {
  const trigger = triggerRef.value;
  if (!trigger || typeof window === 'undefined') return;
  const rect = trigger.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const spaceBelow = viewportHeight - rect.bottom;
  const spaceAbove = rect.top;
  const openAbove = spaceBelow < 220 && spaceAbove > spaceBelow;
  const maxHeight = Math.min(260, Math.max(120, (openAbove ? spaceAbove : spaceBelow) - 16));

  menuStyle.value = {
    position: 'fixed',
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8))}px`,
    minWidth: `${rect.width}px`,
    maxWidth: `min(28rem, calc(100vw - 16px))`,
    maxHeight: `${maxHeight}px`,
    ...(openAbove
      ? { bottom: `${viewportHeight - rect.top + 6}px`, top: 'auto' }
      : { top: `${rect.bottom + 6}px`, bottom: 'auto' }),
  };
}

function openMenu(): void {
  if (props.disabled || isOpen.value) return;
  updateMenuPosition();
  const selectedIdx = resolvedOptions.value.findIndex(
    (opt) => opt.value === currentValue.value && !opt.disabled,
  );
  activeIndex.value =
    selectedIdx >= 0
      ? selectedIdx
      : resolvedOptions.value.findIndex((opt) => !opt.disabled);

  isOpen.value = true;
  nextTick(() => {
    const menu = menuRef.value as (HTMLDivElement & { showPopover?: () => void }) | null;
    try {
      menu?.showPopover?.();
    } catch {
      // Fallback if popover API is unavailable or already open.
    }
    const activeEl = menu?.querySelector('[data-active="true"]') as HTMLElement | null;
    activeEl?.scrollIntoView({ block: 'nearest' });
  });
}

function closeMenu(returnFocus = false): void {
  if (!isOpen.value) return;
  isOpen.value = false;
  const menu = menuRef.value as (HTMLDivElement & { hidePopover?: () => void }) | null;
  try {
    menu?.hidePopover?.();
  } catch {
    // Ignore if already hidden.
  }
  if (returnFocus) {
    triggerRef.value?.focus();
  }
}

function toggleMenu(): void {
  if (isOpen.value) {
    closeMenu(true);
  } else {
    openMenu();
  }
}

function selectOption(opt: UiSelectOption): void {
  if (opt.disabled) return;
  emit('update:modelValue', opt.value);
  emit('change', opt.value);
  closeMenu(true);
}

function moveActive(step: 1 | -1): void {
  const opts = resolvedOptions.value;
  if (opts.length === 0) return;
  let idx = activeIndex.value;
  for (let i = 0; i < opts.length; i += 1) {
    idx = (idx + step + opts.length) % opts.length;
    if (!opts[idx]?.disabled) {
      activeIndex.value = idx;
      nextTick(() => {
        const activeEl = menuRef.value?.querySelector('[data-active="true"]') as HTMLElement | null;
        activeEl?.scrollIntoView({ block: 'nearest' });
      });
      return;
    }
  }
}

function handleTriggerKeydown(event: KeyboardEvent): void {
  if (props.disabled) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (!isOpen.value) {
      openMenu();
    } else {
      moveActive(1);
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (!isOpen.value) {
      openMenu();
    } else {
      moveActive(-1);
    }
  } else if (event.key === 'Enter' || event.key === ' ') {
    if (isOpen.value) {
      event.preventDefault();
      const target = resolvedOptions.value[activeIndex.value];
      if (target && !target.disabled) {
        selectOption(target);
      }
    }
  } else if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault();
    event.stopPropagation();
    closeMenu(true);
  } else if (event.key === 'Tab' && isOpen.value) {
    closeMenu(false);
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!isOpen.value) return;
  const target = event.target as Node;
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) {
    return;
  }
  closeMenu(false);
}

function onWindowScrollOrResize(event: Event): void {
  if (!isOpen.value) return;
  if (event.type === 'scroll' && menuRef.value?.contains(event.target as Node)) {
    return;
  }
  updateMenuPosition();
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown);
  window.addEventListener('resize', onWindowScrollOrResize);
  window.addEventListener('scroll', onWindowScrollOrResize, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  window.removeEventListener('resize', onWindowScrollOrResize);
  window.removeEventListener('scroll', onWindowScrollOrResize, true);
});
</script>

<template>
  <div class="relative" :class="attrs.class">
    <!-- Hidden native input preserves HTML5 required form validation -->
    <input
      v-if="props.required"
      type="text"
      tabindex="-1"
      aria-hidden="true"
      :name="props.name"
      :value="currentValue"
      required
      class="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-0"
    />

    <button
      :id="controlId"
      ref="triggerRef"
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :aria-controls="listboxId"
      :aria-label="props.ariaLabel"
      :disabled="props.disabled"
      class="ui-select-trigger"
      :class="[
        props.size === 'sm' ? 'ui-select-trigger-sm' : '',
        isOpen ? 'ui-select-trigger-open' : '',
      ]"
      @click="toggleMenu"
      @keydown="handleTriggerKeydown"
    >
      <span
        class="min-w-0 flex-1 truncate text-left"
        :class="isPlaceholder ? 'text-slate-500 font-normal' : ''"
      >
        {{ displayLabel }}
      </span>
      <svg
        aria-hidden="true"
        class="ui-select-chevron h-4 w-4 shrink-0 text-slate-500"
        :class="isOpen ? 'rotate-180 text-[var(--brand-primary)]' : ''"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <div
      :id="listboxId"
      ref="menuRef"
      popover="manual"
      role="listbox"
      :aria-labelledby="controlId"
      class="ui-select-menu"
      :class="isOpen ? 'ui-select-menu-open' : ''"
      :style="menuStyle"
    >
      <button
        v-for="(opt, idx) in resolvedOptions"
        :key="`${opt.value}-${idx}`"
        type="button"
        role="option"
        tabindex="-1"
        :disabled="opt.disabled"
        :aria-selected="opt.value === currentValue"
        :data-active="idx === activeIndex"
        class="ui-select-option"
        :class="[
          props.size === 'sm' ? 'ui-select-option-sm' : '',
          opt.value === currentValue ? 'ui-select-option-selected' : '',
          idx === activeIndex ? 'ui-select-option-active' : '',
        ]"
        @mouseenter="activeIndex = idx"
        @click="selectOption(opt)"
      >
        <span class="min-w-0 flex-1 truncate text-left">{{ opt.label }}</span>
        <svg
          v-if="opt.value === currentValue"
          aria-hidden="true"
          class="h-4 w-4 shrink-0 text-[var(--brand-primary)]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>

      <p
        v-if="resolvedOptions.length === 0"
        class="px-3 py-2 text-center text-xs text-slate-400"
      >
        Tidak ada pilihan
      </p>
    </div>
  </div>
</template>
