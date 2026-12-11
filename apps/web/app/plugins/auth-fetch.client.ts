const SKIP_AUTH_REDIRECT_PREFIXES = [
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
  '/api/v1/auth/me',
  '/api/v1/public/',
  '/api/v1/tenant',
];

const AUTH_FETCH_WRAPPED = Symbol.for('widyakala:auth-fetch-wrapped');

function isUnauthorizedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const candidate = error as {
    statusCode?: number;
    status?: number;
    response?: { status?: number };
  };
  return (
    candidate.statusCode === 401 ||
    candidate.status === 401 ||
    candidate.response?.status === 401
  );
}

function shouldHandleSessionExpiry(request: unknown): boolean {
  const url =
    typeof request === 'string'
      ? request
      : request instanceof Request
        ? request.url
        : '';
  if (!url) {
    return false;
  }
  let path = '';
  try {
    path = url.startsWith('http') ? new URL(url).pathname : (url.split('?')[0] ?? '');
  } catch {
    return false;
  }
  if (!path.startsWith('/api/v1/')) {
    return false;
  }
  return !SKIP_AUTH_REDIRECT_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export default defineNuxtPlugin(() => {
  const { user, refreshSession, verifySessionIfStale, handleSessionExpired } = useAuth();
  const baseFetch = globalThis.$fetch;

  if (baseFetch && !(baseFetch as unknown as Record<symbol, boolean>)[AUTH_FETCH_WRAPPED]) {
    async function withAuthRetry<T>(
      executor: () => Promise<T>,
      request: unknown,
    ): Promise<T> {
      try {
        return await executor();
      } catch (error) {
        if (!isUnauthorizedError(error) || !shouldHandleSessionExpiry(request)) {
          throw error;
        }

        const refreshed = await refreshSession();
        if (!refreshed) {
          await handleSessionExpired();
          throw error;
        }

        try {
          return await executor();
        } catch (retryError) {
          if (isUnauthorizedError(retryError)) {
            await handleSessionExpired();
          }
          throw retryError;
        }
      }
    }

    const wrappedFetch = Object.assign(
      ((request: Parameters<typeof baseFetch>[0], options?: Parameters<typeof baseFetch>[1]) =>
        withAuthRetry(() => baseFetch(request, options), request)) as typeof baseFetch,
      {
        raw: ((
          request: Parameters<typeof baseFetch.raw>[0],
          options?: Parameters<typeof baseFetch.raw>[1],
        ) => withAuthRetry(() => baseFetch.raw(request, options), request)) as typeof baseFetch.raw,
        create: baseFetch.create,
        [AUTH_FETCH_WRAPPED]: true,
      },
    );

    globalThis.$fetch = wrappedFetch;
  }

  const globalState = globalThis as unknown as Record<string, boolean>;
  if (!globalState.__widyakalaVisibilityAuthBound) {
    globalState.__widyakalaVisibilityAuthBound = true;
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState !== 'visible' || !user.value) {
        return;
      }
      const route = useRoute();
      if (
        route.path === '/login' ||
        route.path === '/school' ||
        route.path.startsWith('/school/')
      ) {
        return;
      }
      const current = await verifySessionIfStale(30_000);
      if (!current) {
        await handleSessionExpired();
      }
    });
  }
});
