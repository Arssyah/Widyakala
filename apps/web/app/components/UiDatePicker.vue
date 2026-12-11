<script setup lang="ts">
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: string | null;
    id?: string;
    name?: string;
    placeholder?: string;
    size?: 'sm' | 'md';
    disabled?: boolean;
    required?: boolean;
    min?: string | null;
    max?: string | null;
  }>(),
  {
    modelValue: '',
    id: undefined,
    name: undefined,
    placeholder: 'Pilih tanggal...',
    size: 'md',
    disabled: false,
    required: false,
    min: null,
    max: null,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();

const attrs = useAttrs();
const generatedId = useId();
const controlId = computed(() => props.id || `ui-date-${generatedId}`);
const dialogId = computed(() => `${controlId.value}-calendar`);

const triggerRef = ref<HTMLButtonElement | null>(null);
const popupRef = ref<HTMLDivElement | null>(null);
const isOpen = ref(false);
const viewMode = ref<'days' | 'months' | 'years'>('days');
const popupStyle = ref<Record<string, string>>({});

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agt',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function parseIsoDate(iso: string | null | undefined): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number.parseInt(match[1]!, 10);
  const month = Number.parseInt(match[2]!, 10) - 1;
  const day = Number.parseInt(match[3]!, 10);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

const todayInfo = computed(() => {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
    iso: toIsoDate(now.getFullYear(), now.getMonth(), now.getDate()),
  };
});

const parsedValue = computed(() => parseIsoDate(props.modelValue));
const viewYear = ref(parsedValue.value?.year ?? todayInfo.value.year);
const viewMonth = ref(parsedValue.value?.month ?? todayInfo.value.month);
const yearPageStart = ref(Math.floor(viewYear.value / 12) * 12);

const formattedDisplay = computed(() => {
  const p = parsedValue.value;
  if (!p) return '';
  return `${String(p.day).padStart(2, '0')} ${MONTH_SHORT[p.month]} ${p.year}`;
});

interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isDisabled: boolean;
}

function isDateDisabled(iso: string): boolean {
  if (props.min && iso < props.min) return true;
  if (props.max && iso > props.max) return true;
  return false;
}

const calendarDays = computed<CalendarCell[]>(() => {
  const year = viewYear.value;
  const month = viewMonth.value;
  const firstDayOfMonth = new Date(year, month, 1);
  // Monday-first index (0 = Mon ... 6 = Sun)
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: CalendarCell[] = [];
  const selectedIso = props.modelValue?.trim() || '';
  const todayIso = todayInfo.value.iso;

  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const d = daysInPrevMonth - i;
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const iso = toIsoDate(prevYear, prevMonth, d);
    cells.push({
      iso,
      day: d,
      inMonth: false,
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
      isDisabled: isDateDisabled(iso),
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = toIsoDate(year, month, d);
    cells.push({
      iso,
      day: d,
      inMonth: true,
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
      isDisabled: isDateDisabled(iso),
    });
  }

  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d += 1) {
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const iso = toIsoDate(nextYear, nextMonth, d);
    cells.push({
      iso,
      day: d,
      inMonth: false,
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
      isDisabled: isDateDisabled(iso),
    });
  }

  return cells;
});

const yearGrid = computed(() =>
  Array.from({ length: 12 }, (_, idx) => yearPageStart.value + idx),
);

function updatePopupPosition(): void {
  const trigger = triggerRef.value;
  if (!trigger || typeof window === 'undefined') return;
  const rect = trigger.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const popupWidth = Math.min(312, window.innerWidth - 16);
  const spaceBelow = viewportHeight - rect.bottom;
  const spaceAbove = rect.top;
  const openAbove = spaceBelow < 360 && spaceAbove > spaceBelow;

  popupStyle.value = {
    position: 'fixed',
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - popupWidth - 8))}px`,
    width: `${popupWidth}px`,
    ...(openAbove
      ? { bottom: `${viewportHeight - rect.top + 6}px`, top: 'auto' }
      : { top: `${rect.bottom + 6}px`, bottom: 'auto' }),
  };
}

function openPopup(): void {
  if (props.disabled || isOpen.value) return;
  const target = parsedValue.value ?? parseIsoDate(props.min) ?? todayInfo.value;
  viewYear.value = target.year;
  viewMonth.value = target.month;
  yearPageStart.value = Math.floor(target.year / 12) * 12;
  viewMode.value = 'days';

  updatePopupPosition();
  isOpen.value = true;
  nextTick(() => {
    const popup = popupRef.value as (HTMLDivElement & { showPopover?: () => void }) | null;
    try {
      popup?.showPopover?.();
    } catch {
      // Ignore if popover API is unavailable or already open.
    }
  });
}

function closePopup(returnFocus = false): void {
  if (!isOpen.value) return;
  isOpen.value = false;
  const popup = popupRef.value as (HTMLDivElement & { hidePopover?: () => void }) | null;
  try {
    popup?.hidePopover?.();
  } catch {
    // Ignore if already hidden.
  }
  if (returnFocus) {
    triggerRef.value?.focus();
  }
}

function togglePopup(): void {
  if (isOpen.value) {
    closePopup(true);
  } else {
    openPopup();
  }
}

function selectDate(iso: string): void {
  if (isDateDisabled(iso)) return;
  emit('update:modelValue', iso);
  emit('change', iso);
  closePopup(true);
}

function clearDate(): void {
  emit('update:modelValue', '');
  emit('change', '');
  closePopup(true);
}

function selectToday(): void {
  selectDate(todayInfo.value.iso);
}

function stepPrev(): void {
  if (viewMode.value === 'days') {
    if (viewMonth.value === 0) {
      viewMonth.value = 11;
      viewYear.value -= 1;
    } else {
      viewMonth.value -= 1;
    }
  } else if (viewMode.value === 'months') {
    viewYear.value -= 1;
  } else {
    yearPageStart.value -= 12;
  }
}

function stepNext(): void {
  if (viewMode.value === 'days') {
    if (viewMonth.value === 11) {
      viewMonth.value = 0;
      viewYear.value += 1;
    } else {
      viewMonth.value += 1;
    }
  } else if (viewMode.value === 'months') {
    viewYear.value += 1;
  } else {
    yearPageStart.value += 12;
  }
}

function pickMonth(monthIdx: number): void {
  viewMonth.value = monthIdx;
  viewMode.value = 'days';
}

function pickYear(year: number): void {
  viewYear.value = year;
  yearPageStart.value = Math.floor(year / 12) * 12;
  viewMode.value = 'months';
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault();
    event.stopPropagation();
    closePopup(true);
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!isOpen.value) return;
  const target = event.target as Node;
  if (triggerRef.value?.contains(target) || popupRef.value?.contains(target)) {
    return;
  }
  closePopup(false);
}

function onWindowScrollOrResize(): void {
  if (!isOpen.value) return;
  updatePopupPosition();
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
    <input
      v-if="props.required"
      type="text"
      tabindex="-1"
      aria-hidden="true"
      :name="props.name"
      :value="props.modelValue ?? ''"
      required
      class="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-0"
    />

    <button
      :id="controlId"
      ref="triggerRef"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
      :aria-controls="dialogId"
      :disabled="props.disabled"
      class="ui-select-trigger"
      :class="[
        props.size === 'sm' ? 'ui-select-trigger-sm' : '',
        isOpen ? 'ui-select-trigger-open' : '',
      ]"
      @click="togglePopup"
      @keydown="handleKeydown"
    >
      <span
        class="tabular-nums min-w-0 flex-1 truncate text-left"
        :class="!formattedDisplay ? 'font-normal text-slate-500' : ''"
      >
        {{ formattedDisplay || props.placeholder }}
      </span>
      <svg
        aria-hidden="true"
        class="h-4 w-4 shrink-0 transition-colors"
        :class="isOpen ? 'text-[var(--brand-primary)]' : 'text-slate-500'"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
        <line x1="16" x2="16" y1="2" y2="6" />
        <line x1="8" x2="8" y1="2" y2="6" />
        <line x1="3" x2="21" y1="10" y2="10" />
      </svg>
    </button>

    <div
      :id="dialogId"
      ref="popupRef"
      popover="manual"
      role="dialog"
      aria-label="Pilih tanggal"
      class="ui-datepicker-popup"
      :class="isOpen ? 'ui-datepicker-popup-open' : ''"
      :style="popupStyle"
      @keydown="handleKeydown"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5">
        <button
          type="button"
          aria-label="Sebelumnya"
          class="ui-datepicker-nav"
          @click="stepPrev"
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
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <div class="flex items-center gap-1">
          <button
            v-if="viewMode === 'days'"
            type="button"
            class="rounded-lg px-2 py-1 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
            @click="viewMode = 'months'"
          >
            {{ MONTH_NAMES[viewMonth] }}
          </button>
          <button
            v-if="viewMode !== 'years'"
            type="button"
            class="tabular-nums rounded-lg px-2 py-1 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
            @click="viewMode = 'years'"
          >
            {{ viewYear }}
          </button>
          <span
            v-else
            class="tabular-nums px-2 py-1 text-xs font-bold text-slate-800"
          >
            {{ yearPageStart }} – {{ yearPageStart + 11 }}
          </span>
        </div>

        <button
          type="button"
          aria-label="Berikutnya"
          class="ui-datepicker-nav"
          @click="stepNext"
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
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      <div v-if="viewMode === 'days'" class="p-3">
        <div class="grid grid-cols-7 gap-1 text-center">
          <span
            v-for="wd in WEEKDAYS"
            :key="wd"
            class="pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
          >
            {{ wd }}
          </span>

          <button
            v-for="cell in calendarDays"
            :key="cell.iso"
            type="button"
            :disabled="cell.isDisabled"
            class="ui-datepicker-day tabular-nums"
            :class="[
              !cell.inMonth ? 'text-slate-300' : 'text-slate-700',
              cell.isToday && !cell.isSelected ? 'ui-datepicker-day-today' : '',
              cell.isSelected ? 'ui-datepicker-day-selected' : '',
              cell.isDisabled ? 'cursor-not-allowed opacity-35 hover:bg-transparent' : '',
            ]"
            @click="selectDate(cell.iso)"
          >
            {{ cell.day }}
          </button>
        </div>
      </div>

      <div v-else-if="viewMode === 'months'" class="grid grid-cols-3 gap-1.5 p-3">
        <button
          v-for="(mLabel, idx) in MONTH_SHORT"
          :key="mLabel"
          type="button"
          class="rounded-xl py-2.5 text-xs font-semibold transition"
          :class="
            idx === viewMonth
              ? 'bg-[var(--brand-primary)] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          "
          @click="pickMonth(idx)"
        >
          {{ mLabel }}
        </button>
      </div>

      <div v-else class="grid grid-cols-3 gap-1.5 p-3">
        <button
          v-for="yr in yearGrid"
          :key="yr"
          type="button"
          class="tabular-nums rounded-xl py-2.5 text-xs font-semibold transition"
          :class="
            yr === viewYear
              ? 'bg-[var(--brand-primary)] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          "
          @click="pickYear(yr)"
        >
          {{ yr }}
        </button>
      </div>

      <div class="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2">
        <button
          type="button"
          :disabled="isDateDisabled(todayInfo.iso)"
          class="rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)] transition hover:bg-[var(--brand-tint)] disabled:cursor-not-allowed disabled:opacity-40"
          @click="selectToday"
        >
          Hari Ini
        </button>
        <button
          v-if="!props.required && props.modelValue"
          type="button"
          class="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
          @click="clearDate"
        >
          Hapus
        </button>
        <button
          v-else
          type="button"
          class="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
          @click="closePopup(true)"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
</template>
