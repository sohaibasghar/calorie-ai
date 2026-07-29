import { Text } from 'react-native';

import { Button, Screen } from '../components/ui';
import { useAuthStore } from '../store/auth.store';

/**
 * Sign out (FR-016).
 *
 * A confirmation screen rather than a drawer item that acts immediately: an
 * accidental tap in a drawer is easy, and re-entering a password is a
 * disproportionate penalty for one.
 *
 * Session material is cleared regardless of what the server says — signing out is
 * the person's intent, and a failed network call must not leave credentials on
 * the device.
 */
export function SignOutScreen() {
  const signOut = useAuthStore(state => state.signOut);

  return (
    <Screen edges={{ top: false }}>
      <Text className="text-2xl font-semibold text-text-primary">Sign out</Text>
      <Text className="text-base text-text-secondary">
        Your log stays on your account. You will need to sign in again to reach
        it.
      </Text>
      <Button
        label="Sign out"
        variant="danger"
        onPress={() => {
          signOut().catch(() => {
            // clearSession already ran; the store transition is what could still
            // fail, and the person's intent is to be signed out either way.
            useAuthStore.setState({
              status: 'anonymous',
              accessToken: null,
              refreshToken: null,
            });
          });
        }}
      />
    </Screen>
  );
}
