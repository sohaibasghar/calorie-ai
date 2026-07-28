import { QueryClient } from '@tanstack/react-query';

import { isRetryableFailure } from '../api/errors';

/**
 * The single QueryClient. Server state lives here and nowhere else
 * (Principle II) — nothing server-derived is copied into Zustand.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Long enough that a cached screen renders instantly on return, short
      // enough that a day's log is not stale by the afternoon.
      staleTime: 30_000,
      gcTime: 1000 * 60 * 60 * 24 * 7,

      // Retrying a 401 or a 422 cannot succeed and only delays the error the
      // person needs to see (FR-025 requires failures be visible, not hidden
      // behind spinners).
      retry: (failureCount, error) =>
        failureCount < 2 && isRetryableFailure(error),
    },
    mutations: {
      // Writes never retry automatically. Constitution XIV requires an offline
      // write to fail explicitly and retryably — the person retries, not us,
      // because a silent background retry is indistinguishable from a queue.
      retry: false,
    },
  },
});
