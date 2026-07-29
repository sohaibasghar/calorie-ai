import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../../theme';

export type ToastTone = 'neutral' | 'danger';

export type ToastMessage = {
  id: string;
  text: string;
  tone: ToastTone;
  /** Present when the failure is worth retrying (FR-025). */
  onRetry?: () => void;
};

/**
 * A transient message. Tone comes from semantic roles, so it is legible in both
 * appearances without the component knowing which one is active.
 *
 * Auto-dismiss is skipped when a retry is offered: a message the person is meant
 * to act on must not vanish while they are reading it.
 */
export function Toast({
  message,
  onDismiss,
}: {
  message: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (message.onRetry) {
      return;
    }
    const timer = setTimeout(() => onDismiss(message.id), 4000);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`rounded-lg p-4 ${
        message.tone === 'danger' ? 'bg-danger' : 'bg-surface-raised'
      } border border-border`}
      style={{ marginBottom: insets.bottom + spacing[2] }}
    >
      <Text
        className={`text-base ${
          message.tone === 'danger' ? 'text-danger-text' : 'text-text-primary'
        }`}
      >
        {message.text}
      </Text>

      {message.onRetry ? (
        <Pressable
          onPress={() => {
            message.onRetry?.();
            onDismiss(message.id);
          }}
          accessibilityRole="button"
          className="pt-2"
        >
          <Text
            className={`text-base font-semibold ${
              message.tone === 'danger' ? 'text-danger-text' : 'text-accent'
            }`}
          >
            Try again
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
