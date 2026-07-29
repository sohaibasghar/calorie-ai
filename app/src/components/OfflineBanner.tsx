import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../theme';

/**
 * Persistent indication of lost connectivity (FR-023).
 *
 * Presentational: `ConnectivityFrame` owns the connectivity state and decides
 * whether this renders. Keeping the subscription in one place means the banner and
 * the inset shift it triggers can never disagree.
 *
 * The connectivity source is `onlineManager`, which `setupQueryLifecycle` wires to
 * NetInfo — the same signal the query layer pauses writes on. That shared source is
 * what makes SC-004's two-second target meaningful rather than a race between two
 * independent listeners.
 *
 * It takes the top inset because while it is showing it *is* the top of the screen.
 */
export function OfflineBanner() {
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="bg-warning px-4"
      style={{
        paddingTop: insets.top + spacing[2],
        paddingBottom: spacing[2],
      }}
    >
      <Text className="text-center text-sm font-semibold text-warning-text">
        No connection. You can read what is already loaded, but not save
        changes.
      </Text>
    </View>
  );
}
