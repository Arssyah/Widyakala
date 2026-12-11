import type { UserProfile } from '~/types/auth';

let inFlightRefresh: Promise<UserProfile | null> | null = null;
let isRedirectingToLogin = false;

export function useAuth() {
  const user = useState<UserProfile | null>('auth:user', () => null);
  const loaded = useState<boolean>('auth:loaded', () => false);
  const lastVerifiedAt = useState<number>('auth:lastVerifiedAt', () => 0);
  const requestFetch = useRequestFetch();
  const { runWithSplash } = useAuthSplash();

  async function refreshSession(): Promise<UserProfile | null> {
    if (!import.meta.client) {
      return null;
    }

    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    inFlightRefresh = (async () => {
      try {
        const refreshed = await $fetch<{ user: UserProfile }>('/api/v1/auth/refresh', {
          method: 'POST',
        });
        user.value = refreshed.user;
        loaded.value = true;
        lastVerifiedAt.value = Date.now();
        return refreshed.user;
      } catch {
        user.value = null;
        loaded.value = true;
        lastVerifiedAt.value = 0;
        return null;
      } finally {
        inFlightRefresh = null;
      }
    })();

    return inFlightRefresh;
  }

  async function fetchMe(force = false): Promise<UserProfile | null> {
    if (loaded.value && !force) {
      return user.value;
    }

    try {
      const res = await requestFetch<{ user: UserProfile }>('/api/v1/auth/me');
      user.value = res.user;
      lastVerifiedAt.value = Date.now();
    } catch {
      if (import.meta.client) {
        await refreshSession();
      } else {
        user.value = null;
        lastVerifiedAt.value = 0;
      }
    } finally {
      loaded.value = true;
    }

    return user.value;
  }

  async function verifySessionIfStale(maxAgeMs = 5000): Promise<UserProfile | null> {
    if (Date.now() - lastVerifiedAt.value <= maxAgeMs) {
      return user.value;
    }
    return fetchMe(true);
  }

  async function handleSessionExpired(): Promise<void> {
    user.value = null;
    loaded.value = true;
    lastVerifiedAt.value = 0;

    if (!import.meta.client) {
      return;
    }

    const route = useRoute();
    const isPublicRoute =
      route.path === '/login' ||
      route.path === '/school' ||
      route.path.startsWith('/school/');

    if (isPublicRoute || isRedirectingToLogin) {
      return;
    }

    isRedirectingToLogin = true;
    try {
      await navigateTo('/login', { replace: true });
    } finally {
      isRedirectingToLogin = false;
    }
  }

  async function login(loginId: string, password: string): Promise<UserProfile> {
    const res = await $fetch<{ user: UserProfile }>('/api/v1/auth/login', {
      method: 'POST',
      body: { loginId, password },
    });
    user.value = res.user;
    loaded.value = true;
    lastVerifiedAt.value = Date.now();
    return res.user;
  }

  async function changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<UserProfile> {
    const res = await $fetch<{ user: UserProfile }>('/api/v1/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
    user.value = res.user;
    loaded.value = true;
    lastVerifiedAt.value = Date.now();
    return res.user;
  }

  async function logout(): Promise<void> {
    // Capture account name before clearing user state so the logout splash can display it.
    const accountName = user.value?.fullName?.trim() || user.value?.loginId || '';

    await runWithSplash({
      mode: 'logout',
      accountName,
      action: async () => {
        try {
          await $fetch('/api/v1/auth/logout', { method: 'POST' });
        } catch {
          // Ignore already-expired session on logout so local state always clears.
        } finally {
          user.value = null;
          loaded.value = true;
          lastVerifiedAt.value = 0;
          await navigateTo('/login');
        }
      },
    });
  }

  return {
    user: readonly(user),
    loaded: readonly(loaded),
    fetchMe,
    refreshSession,
    verifySessionIfStale,
    handleSessionExpired,
    login,
    changePassword,
    logout,
  };
}
