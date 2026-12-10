import type { UserProfile } from '~/types/auth';

export function useAuth() {
  const user = useState<UserProfile | null>('auth:user', () => null);
  const loaded = useState<boolean>('auth:loaded', () => false);
  const requestFetch = useRequestFetch();

  async function fetchMe(force = false): Promise<UserProfile | null> {
    if (loaded.value && !force) {
      return user.value;
    }

    try {
      const res = await requestFetch<{ user: UserProfile }>('/api/v1/auth/me');
      user.value = res.user;
    } catch {
      if (import.meta.client) {
        try {
          const refreshed = await $fetch<{ user: UserProfile }>('/api/v1/auth/refresh', {
            method: 'POST',
          });
          user.value = refreshed.user;
        } catch {
          user.value = null;
        }
      } else {
        user.value = null;
      }
    } finally {
      loaded.value = true;
    }

    return user.value;
  }

  async function login(loginId: string, password: string): Promise<UserProfile> {
    const res = await $fetch<{ user: UserProfile }>('/api/v1/auth/login', {
      method: 'POST',
      body: { loginId, password },
    });
    user.value = res.user;
    loaded.value = true;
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
    return res.user;
  }

  async function logout(): Promise<void> {
    const { runWithSplash } = useAuthSplash();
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
          await navigateTo('/login');
        }
      },
    });
  }

  return {
    user: readonly(user),
    loaded: readonly(loaded),
    fetchMe,
    login,
    changePassword,
    logout,
  };
}
