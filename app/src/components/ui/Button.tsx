import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { HIT_SLOP_MIN } from '../../theme';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  children?: ReactNode;
};

/**
 * Semantic tokens only — no colour literal, and no branch on the appearance
 * (constitution XVI). `bg-accent` resolves through a CSS variable that
 * ThemeProvider sets per appearance, so this is correct in light and dark by
 * construction rather than by having been checked in both.
 *
 * Pressable over TouchableOpacity, per the vercel-react-native-skills rule.
 */
const surfaceByVariant: Record<Variant, string> = {
  primary: 'bg-accent',
  secondary: 'bg-surface-raised border border-border-strong',
  danger: 'bg-danger',
};

const labelByVariant: Record<Variant, string> = {
  primary: 'text-accent-text',
  secondary: 'text-text-primary',
  danger: 'text-danger-text',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityHint,
}: Props) {
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      hitSlop={8}
      style={{ minHeight: HIT_SLOP_MIN }}
      className={`items-center justify-center rounded-lg px-4 ${surfaceByVariant[variant]} ${inactive ? 'opacity-50' : ''}`}
    >
      {loading ? (
        <ActivityIndicator />
      ) : (
        <View>
          <Text
            className={`text-base font-semibold ${labelByVariant[variant]}`}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
