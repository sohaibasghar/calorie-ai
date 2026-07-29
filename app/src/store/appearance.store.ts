import { colorScheme } from 'nativewind';
import { create } from 'zustand';

import { readString, StorageKey, writeString } from '../lib/storage/mmkv';

/**
 * What the person chose — not what is currently being rendered.
 *
 * Storing the *preference* rather than the resolved appearance is what makes
 * Story 6 scenario 5 correct by construction: `system` keeps following the device,
 * and an explicit `light` or `dark` is never overridden by a device change,
 * because there is nothing to overwrite it with (FR-034).
 */
export type AppearancePreference = 'light' | 'dark' | 'system';

const PREFERENCES: readonly AppearancePreference[] = [
  'light',
  'dark',
  'system',
];

function isPreference(value: unknown): value is AppearancePreference {
  return (
    typeof value === 'string' &&
    (PREFERENCES as readonly string[]).includes(value)
  );
}

/**
 * Reads the stored preference synchronously.
 *
 * Synchronous is the whole point (FR-033): this runs during module
 * initialisation, before the first render, so no frame is ever drawn in the wrong
 * appearance. An unknown or absent value falls back to `system`, which is also
 * what a first launch gets — the app matches the device until told otherwise.
 */
function readStoredPreference(): AppearancePreference {
  const stored = readString(StorageKey.appearance);
  return isPreference(stored) ? stored : 'system';
}

/**
 * Applied at module scope, **before React renders anything**.
 *
 * NativeWind accepts `'system'` directly and resolves it itself, which is why
 * there is no `Appearance.addChangeListener` here: while the preference is
 * `system`, NativeWind follows the device with no restart and no code of ours
 * (research §13).
 *
 * Requires `darkMode: 'class'` in tailwind.config.js. With the default `'media'`
 * the preset follows the OS only and this call silently does nothing — which
 * looks exactly like a broken toggle.
 */
const initial = readStoredPreference();
colorScheme.set(initial);

/**
 * Re-applies the stored preference, and — more importantly — gives App.tsx
 * something to *call*.
 *
 * The `colorScheme.set` above already runs when this module is first imported, so
 * this is idempotent. It exists because a bare `import './store/appearance.store'`
 * for a side effect is the kind of line that gets deleted as unused; an explicit
 * call at App's module scope, next to `connectAuthToApiClient()`, states the
 * ordering requirement where someone reading App can see it.
 */
export function applyStoredAppearance(): void {
  colorScheme.set(useAppearanceStore.getState().preference);
}

type AppearanceState = {
  preference: AppearancePreference;
  setPreference: (preference: AppearancePreference) => void;
};

/**
 * Client state only (Principle II). The store owns persistence of the preference;
 * NativeWind owns the resolved appearance used for rendering. Components read
 * neither — they read semantic tokens (Principle XVI).
 */
export const useAppearanceStore = create<AppearanceState>(set => ({
  preference: initial,

  setPreference: preference => {
    // Applied before the write: rendering should not wait on storage, and a
    // failed write must not leave the UI disagreeing with the choice just made.
    colorScheme.set(preference);
    writeString(StorageKey.appearance, preference);
    set({ preference });
  },
}));
