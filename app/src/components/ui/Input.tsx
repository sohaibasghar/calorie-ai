import { Text, TextInput, View, type TextInputProps } from 'react-native';

import { HIT_SLOP_MIN } from '../../theme';

type Props = TextInputProps & {
  label: string;
  /**
   * Shown beneath the field. Present means invalid, so the field also reports
   * itself as invalid to assistive technology rather than only looking wrong.
   */
  error?: string;
};

export function Input({ label, error, ...rest }: Props) {
  return (
    <View className="gap-1">
      <Text className="text-sm text-text-secondary">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        aria-invalid={Boolean(error)}
        // Not a token: this is the OS placeholder colour slot, which takes a
        // value rather than a class. Sourced from the same semantic role via
        // the CSS variable that className would have used.
        className={`rounded-lg border bg-surface-raised px-3 text-base text-text-primary ${
          error ? 'border-danger' : 'border-border'
        }`}
        style={{ minHeight: HIT_SLOP_MIN }}
        {...rest}
      />
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
