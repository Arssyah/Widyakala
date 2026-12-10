export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  variant: ToastVariant;
  title: string;
  message?: string;
  durationMs: number;
}

export interface ShowToastOptions {
  variant?: ToastVariant;
  title: string;
  message?: string;
  durationMs?: number;
}

const DEFAULT_DURATION_MS: Record<ToastVariant, number> = {
  success: 1000,
  info: 1000,
  warning: 1000,
  error: 1000,
};

const MAX_VISIBLE_TOASTS = 4;

type DocumentWithAriaNotify = Document & {
  ariaNotify?: (announcement: string) => void;
};

export function useToast() {
  const toasts = useState<ToastItem[]>('ui:toasts', () => []);
  const sequence = useState<number>('ui:toast-seq', () => 0);
  const liveAnnouncement = useState<string>('ui:toast-live', () => '');

  function announce(title: string, message?: string): void {
    if (!import.meta.client || typeof document === 'undefined') {
      return;
    }
    const text = message ? `${title}. ${message}` : title;
    const doc = document as DocumentWithAriaNotify;
    if (typeof doc.ariaNotify === 'function') {
      doc.ariaNotify(text);
      return;
    }
    liveAnnouncement.value = '';
    queueMicrotask(() => {
      liveAnnouncement.value = text;
    });
  }

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter((item) => item.id !== id);
  }

  function show(options: ShowToastOptions): number {
    const variant = options.variant ?? 'success';
    const id = sequence.value + 1;
    sequence.value = id;

    const item: ToastItem = {
      id,
      variant,
      title: options.title,
      message: options.message,
      durationMs: options.durationMs ?? DEFAULT_DURATION_MS[variant],
    };

    const next = [...toasts.value, item];
    toasts.value = next.slice(-MAX_VISIBLE_TOASTS);
    announce(item.title, item.message);
    return id;
  }

  function success(title: string, message?: string, durationMs?: number): number {
    return show({ variant: 'success', title, message, durationMs });
  }

  function info(title: string, message?: string, durationMs?: number): number {
    return show({ variant: 'info', title, message, durationMs });
  }

  function warning(title: string, message?: string, durationMs?: number): number {
    return show({ variant: 'warning', title, message, durationMs });
  }

  function error(title: string, message?: string, durationMs?: number): number {
    return show({ variant: 'error', title, message, durationMs });
  }

  return {
    toasts: readonly(toasts),
    liveAnnouncement: readonly(liveAnnouncement),
    show,
    success,
    info,
    warning,
    error,
    dismiss,
  };
}
