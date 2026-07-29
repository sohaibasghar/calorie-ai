import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';

import { env } from '../../config/env';
import { ApiError, normaliseError } from '../errors';

/**
 * The HTTP client. Every request goes through here so auth, refresh, and error
 * normalisation exist in exactly one place.
 */
export const api: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Callbacks the auth store installs. The client cannot import the store — that
 * would be a cycle, and it would make this module untestable without a store —
 * so the store pushes its handles in at startup instead.
 */
type SessionBridge = {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onRefreshed: (tokens: {
    accessToken: string;
    refreshToken: string;
  }) => Promise<void> | void;
  onSessionLost: () => Promise<void> | void;
};

let bridge: SessionBridge | null = null;

export function connectSession(next: SessionBridge): void {
  bridge = next;
}

api.interceptors.request.use(config => {
  const token = bridge?.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * The single in-flight refresh.
 *
 * ⚠️ This is the mechanism SC-003 exists to catch, and it only works as a pair
 * with the backend's rotation-with-reuse-detection. The backend invalidates a
 * refresh token the moment it is exchanged and revokes the entire rotation chain
 * if an already-used token is presented again. So if five concurrent 401s each
 * started their own refresh, four would present a token that the first had
 * already rotated, the chain would be revoked, and the person would be signed
 * out — the exact failure FR-012 and SC-003 forbid.
 *
 * The first 401 stores its promise here; every concurrent 401 awaits that same
 * promise and then replays its original request.
 */
let refreshInFlight: Promise<string> | null = null;

/** Marks the refresh call itself, so it never re-enters this interceptor. */
const SKIP_REFRESH = 'x-skip-refresh';

async function performRefresh(): Promise<string> {
  const refreshToken = bridge?.getRefreshToken();
  if (!refreshToken) {
    throw new ApiError('session_invalid', 'Your session has expired.');
  }

  // Deliberately a bare axios call, not `api`: routing it through the instance
  // would re-enter this interceptor on failure and recurse until the stack blew.
  const response = await axios.post<{
    accessToken: string;
    refreshToken: string;
  }>(
    '/auth/refresh',
    { refreshToken },
    { baseURL: env.apiUrl, headers: { [SKIP_REFRESH]: 'true' } },
  );

  await bridge?.onRefreshed(response.data);
  return response.data.accessToken;
}

api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const original = error.config as
      (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    const isAuthFailure = error.response?.status === 401;
    const alreadyRetried = original?._retried === true;
    const isRefreshCall = Boolean(original?.headers?.[SKIP_REFRESH]);

    if (!isAuthFailure || alreadyRetried || isRefreshCall || !original) {
      return Promise.reject(normaliseError(error));
    }

    try {
      // Whoever arrives first starts the refresh; everyone else awaits it.
      refreshInFlight ??= performRefresh().finally(() => {
        refreshInFlight = null;
      });

      const accessToken = await refreshInFlight;

      original._retried = true;
      original.headers.Authorization = `Bearer ${accessToken}`;
      return api.request(original);
    } catch (refreshFailure) {
      // Terminal: the long-lived session is gone. Clear it and return to
      // signed-out with an explanation — never a half-signed-in state
      // (Story 2 scenario 4).
      await bridge?.onSessionLost();
      return Promise.reject(normaliseError(refreshFailure));
    }
  },
);
