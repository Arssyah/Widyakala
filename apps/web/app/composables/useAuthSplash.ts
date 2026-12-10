export type AuthSplashMode = 'login' | 'logout';

export interface AuthSplashState {
  visible: boolean;
  mode: AuthSplashMode;
  accountName: string;
}

export interface RunWithSplashOptions {
  mode: AuthSplashMode;
  accountName: string;
  action: () => Promise<void>;
  minDurationMs?: number;
}

const DEFAULT_SPLASH_DURATION_MS = 1350;
const REDUCED_MOTION_SPLASH_DURATION_MS = 450;

function prefersReducedMotion(): boolean {
  if (!import.meta.client || typeof window === 'undefined') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function waitMs(durationMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

export function useAuthSplash() {
  const splash = useState<AuthSplashState>('auth:splash', () => ({
    visible: false,
    mode: 'login',
    accountName: '',
  }));

  // Tracks the latest transition so overlapping calls never dismiss a newer splash.
  const activeRunId = useState<number>('auth:splash-run-id', () => 0);

  function showSplash(mode: AuthSplashMode, accountName: string): number {
    const nextRunId = activeRunId.value + 1;
    activeRunId.value = nextRunId;
    splash.value = {
      visible: true,
      mode,
      accountName: accountName.trim(),
    };
    return nextRunId;
  }

  function hideSplash(runId?: number): void {
    if (runId !== undefined && activeRunId.value !== runId) {
      return;
    }
    splash.value = {
      ...splash.value,
      visible: false,
    };
  }

  async function runWithSplash(options: RunWithSplashOptions): Promise<void> {
    const runId = showSplash(options.mode, options.accountName);
    const minDuration = prefersReducedMotion()
      ? REDUCED_MOTION_SPLASH_DURATION_MS
      : (options.minDurationMs ?? DEFAULT_SPLASH_DURATION_MS);

    try {
      await Promise.all([options.action(), waitMs(minDuration)]);
    } finally {
      hideSplash(runId);
    }
  }

  return {
    splash: readonly(splash),
    showSplash,
    hideSplash,
    runWithSplash,
  };
}
