import { createMMKV } from 'react-native-mmkv';

/**
 * Synchronous key-value storage for non-sensitive state: the persisted query
 * cache and the appearance preference.
 *
 * **Not for credentials.** Session material goes in the keychain (FR-014); MMKV
 * is not encrypted by default.
 *
 * Synchronous matters. The appearance preference is read during module
 * initialisation, before the first render, which is the only way to satisfy
 * FR-033's "no frame drawn in the wrong appearance". An async store guarantees a
 * visible flash on every cold start.
 *
 * MMKV 4 is the Nitro rewrite: `MMKV` is a **type only** and instances come from
 * `createMMKV()`, while `delete()` is now `remove()`. Every pre-4 example uses
 * `new MMKV(...)` and `.delete(...)`, so this differs from anything remembered.
 */
export const storage = createMMKV({ id: 'calorieai' });

export const StorageKey = {
  queryCache: 'query-cache',
  appearance: 'appearance',
} as const;

export function readString(key: string): string | undefined {
  return storage.getString(key);
}

export function writeString(key: string, value: string): void {
  storage.set(key, value);
}

export function removeKey(key: string): void {
  storage.remove(key);
}
