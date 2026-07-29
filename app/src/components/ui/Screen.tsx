import type { PropsWithChildren } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../../theme';

type Props = PropsWithChildren<{
  /** Scrollable content. Off for screens that must not scroll (e.g. a splash). */
  scroll?: boolean;
  /**
   * Edges the navigator already handles. A screen inside a navigator with a
   * header must not add top padding, or the gap doubles; one inside tabs must not
   * add bottom padding.
   */
  edges?: { top?: boolean; bottom?: boolean };
}>;

/**
 * Screen container that gets safe areas right.
 *
 * **Why not `SafeAreaView`:** wrapping a `ScrollView` in `SafeAreaView` insets the
 * *viewport*, so content stops short of the notch and the area above it becomes
 * dead space that content cannot scroll beneath. That looks like a letterboxed
 * screen on a notched device.
 *
 * Instead the insets go on `contentContainerStyle`, so content *starts* clear of
 * the notch and the home indicator but still scrolls underneath them — which is
 * what the platform does and what `ui-safe-area-scroll` prescribes.
 *
 * Insets are additive with the base padding rather than replacing it: a device
 * with no notch still gets comfortable margins.
 */
export function Screen({
  children,
  scroll = true,
  edges = { top: true, bottom: true },
}: Props) {
  const insets = useSafeAreaInsets();

  const padding = {
    paddingTop: (edges.top ? insets.top : 0) + spacing[6],
    paddingBottom: (edges.bottom ? insets.bottom : 0) + spacing[6],
    paddingLeft: insets.left + spacing[6],
    paddingRight: insets.right + spacing[6],
    gap: spacing[4],
  };

  if (!scroll) {
    return (
      <View className="flex-1 bg-surface" style={padding}>
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={padding}
      keyboardShouldPersistTaps="handled"
      // Lets the keyboard dismiss by dragging, which on a form-heavy screen is
      // the difference between reachable and not on a small device.
      keyboardDismissMode="interactive"
    >
      {children}
    </ScrollView>
  );
}
