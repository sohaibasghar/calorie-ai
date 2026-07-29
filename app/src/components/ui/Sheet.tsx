import type { PropsWithChildren } from 'react';
import { Modal, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../../theme';

/**
 * Bottom sheet over a native Modal.
 *
 * A native modal rather than an in-tree absolute view, per the
 * `ui-native-modals` rule: it gets the platform's own presentation, dismissal
 * gesture, and accessibility focus trapping for free.
 *
 * The scrim colour comes from the `overlay` semantic role, so a sheet opened in
 * dark mode is dark too — quickstart step 26 checks exactly this, because a sheet
 * left in the previous appearance is a classic half-themed miss.
 */
export function Sheet({
  visible,
  onClose,
  children,
}: PropsWithChildren<{ visible: boolean; onClose: () => void }>) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 justify-end bg-overlay"
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
      >
        {/* Stops a tap inside the sheet from closing it. */}
        <Pressable
          onPress={() => undefined}
          className="rounded-t-xl border-t border-border bg-surface-raised"
          style={{
            paddingTop: spacing[6],
            paddingBottom: insets.bottom + spacing[6],
            paddingHorizontal: spacing[6],
            gap: spacing[4],
          }}
        >
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
