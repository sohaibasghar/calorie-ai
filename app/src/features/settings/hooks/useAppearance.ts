import { useColorScheme } from 'nativewind';

import {
  useAppearanceStore,
  type AppearancePreference,
} from '../../../store/appearance.store';

export type AppearanceOption = {
  value: AppearancePreference;
  label: string;
  hint: string;
};

/**
 * `system` is listed first, and is the default, because matching the device is
 * what someone expects until they say otherwise.
 */
export const APPEARANCE_OPTIONS: readonly AppearanceOption[] = [
  {
    value: 'system',
    label: 'Match device',
    hint: 'Follows your system setting.',
  },
  {
    value: 'light',
    label: 'Light',
    hint: 'Always light, whatever the device.',
  },
  { value: 'dark', label: 'Dark', hint: 'Always dark, whatever the device.' },
];

/**
 * Orchestration for the appearance control (FR-032 to FR-034).
 *
 * Two different values, deliberately kept distinct:
 *
 * - `preference` is what the person chose, including `system`. The control shows
 *   this — a radio group that snapped from "Match device" to "Dark" the moment it
 *   was selected would have thrown the choice away.
 * - `resolved` is what is actually being rendered, from NativeWind. Shown as a
 *   subtitle so `system` is not opaque about what it currently means.
 */
export function useAppearance() {
  const preference = useAppearanceStore(state => state.preference);
  const setPreference = useAppearanceStore(state => state.setPreference);

  // Updates on a device appearance change while the preference is `system`, with
  // no restart and no listener of ours.
  const { colorScheme } = useColorScheme();
  const resolved = colorScheme ?? 'light';

  return {
    options: APPEARANCE_OPTIONS,
    preference,
    setPreference,
    resolved,
    resolvedLabel: resolved === 'dark' ? 'Dark' : 'Light',
  };
}
