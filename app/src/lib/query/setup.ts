import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Wires TanStack Query's managers to React Native's lifecycle.
 *
 * **Without this, refetch-on-focus and offline pausing silently do nothing** —
 * they default to browser events that do not exist here. Nothing errors; the
 * features just never fire, which is the hardest class of defect to notice
 * (PRD §4).
 *
 * `onlineManager` is also what the offline banner reads (FR-023), so this is
 * what makes connectivity visible within 2 seconds (SC-004).
 *
 * Call once, before the first render. Returns a teardown for tests.
 */
export function setupQueryLifecycle(): () => void {
  // setEventListener returns void; NetInfo's own unsubscribe is handed to
  // onlineManager, which calls it when the listener is replaced.
  onlineManager.setEventListener(setOnline =>
    NetInfo.addEventListener(state => {
      setOnline(Boolean(state.isConnected));
    }),
  );

  const appStateSubscription = AppState.addEventListener(
    'change',
    (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active');
    },
  );

  return () => {
    appStateSubscription.remove();
  };
}
