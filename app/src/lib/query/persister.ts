import type { Persister } from '@tanstack/react-query-persist-client';

import {
  StorageKey,
  readString,
  removeKey,
  writeString,
} from '../storage/mmkv';

/**
 * MMKV-backed persister for the **query cache only**.
 *
 * Constitution XIV forbids a resumable write queue: the mutation cache is not
 * persisted and `PersistQueryClientProvider`'s mutation resumption is not used.
 * Half-implementing offline writes produces mutations that replay days later and
 * duplicate a person's meals, which is worse than failing loudly at the time.
 *
 * Synchronous under the hood, so the cache is available before first paint —
 * which is what SC-006 measures.
 */
export const mmkvPersister: Persister = {
  persistClient: client => {
    writeString(StorageKey.queryCache, JSON.stringify(client));
    return Promise.resolve();
  },
  restoreClient: () => {
    const raw = readString(StorageKey.queryCache);
    if (!raw) {
      return Promise.resolve(undefined);
    }
    try {
      return Promise.resolve(JSON.parse(raw));
    } catch {
      // A corrupt cache must not brick the app. Drop it and start cold; the
      // alternative is a launch crash with no way out short of reinstalling.
      removeKey(StorageKey.queryCache);
      return Promise.resolve(undefined);
    }
  },
  removeClient: () => {
    removeKey(StorageKey.queryCache);
    return Promise.resolve();
  },
};
