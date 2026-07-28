import { vars } from 'nativewind';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { semantic, type Appearance } from './semantic';

/**
 * Applies the semantic roles for the active appearance as CSS variables, using
 * NativeWind's `vars()`.
 *
 * This is the mechanism that keeps constitution XVI honest: every colour a
 * component references resolves through a variable set here, so the light-to-dark
 * decision is made once, in semantic.ts, and never inside a component.
 */
const styles: Record<Appearance, ReturnType<typeof vars>> = {
  light: vars(
    Object.fromEntries(
      Object.entries(semantic.light).map(([role, value]) => [
        `--color-${role}`,
        value,
      ]),
    ),
  ),
  dark: vars(
    Object.fromEntries(
      Object.entries(semantic.dark).map(([role, value]) => [
        `--color-${role}`,
        value,
      ]),
    ),
  ),
};

export function ThemeProvider({
  appearance,
  children,
}: PropsWithChildren<{ appearance: Appearance }>) {
  return (
    <View className="flex-1" style={styles[appearance]}>
      {children}
    </View>
  );
}
