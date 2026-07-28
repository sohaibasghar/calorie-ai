import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

import { semantic, type Appearance } from './semantic';

/**
 * React Navigation carries its own theme and paints navigator backgrounds,
 * headers, and card surfaces from it. Fed separately from the rest of the UI, the
 * screen body flips appearance and the chrome does not — which is the usual way
 * a half-applied dark mode ships (research §13).
 *
 * Derived from the same semantic roles, so there is one mapping and not two.
 */
export function navigationTheme(appearance: Appearance): Theme {
  const roles = semantic[appearance];
  const base = appearance === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...base,
    dark: appearance === 'dark',
    colors: {
      ...base.colors,
      primary: roles.accent,
      background: roles.surface,
      card: roles['surface-raised'],
      text: roles['text-primary'],
      border: roles.border,
      notification: roles.danger,
    },
  };
}

/**
 * The status bar is separate again. Dark text on a dark bar is invisible, so its
 * content style must follow the appearance (quickstart step 27).
 */
export function statusBarStyle(appearance: Appearance): 'light' | 'dark' {
  return appearance === 'dark' ? 'light' : 'dark';
}
