import {
  NavigationContainer,
  type LinkingOptions,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';

import { useAuthStore } from '../store/auth.store';
import { AppDrawer } from './AppDrawer';
import { AuthStack } from './AuthStack';
import { navigationTheme, statusBarStyle, type Appearance } from '../theme';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Deep links are declared explicitly here, alongside the param lists — with
 * React Navigation they do not fall out of a file tree (PRD §5).
 */
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['calorieai://', 'https://calorieai.app'],
  config: {
    screens: {
      Auth: { screens: { ForgotPassword: 'reset-password' } },
    },
  },
};

function Splash() {
  return (
    <View className="flex-1 items-center justify-center bg-surface">
      <ActivityIndicator />
    </View>
  );
}

/**
 * The three-state auth switch (FR-015).
 *
 * Branches are rendered conditionally rather than navigated between: while
 * authenticated there is no reachable route to sign-in and no back gesture out of
 * the shell — the property route groups would have given for free (FR-021,
 * FR-022).
 *
 * `restoring` is a distinct state, not a falsy `authenticated`. With a boolean the
 * sign-in screen flashes on every cold start while the keychain is read, which is
 * what SC-002 measures.
 */
export function RootNavigator({ appearance }: { appearance: Appearance }) {
  const status = useAuthStore(state => state.status);
  const restore = useAuthStore(state => state.restore);

  useEffect(() => {
    restore().catch(() => {
      // A keychain read that throws must resolve to signed-out. Left unhandled,
      // status stays 'restoring' and the person sits on the splash forever.
      useAuthStore.setState({ status: 'anonymous' });
    });
  }, [restore]);

  if (status === 'restoring') {
    return <Splash />;
  }

  return (
    <NavigationContainer theme={navigationTheme(appearance)} linking={linking}>
      <StatusBar
        barStyle={
          statusBarStyle(appearance) === 'light'
            ? 'light-content'
            : 'dark-content'
        }
      />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {status === 'authenticated' ? (
          <Stack.Screen name="App" component={AppDrawer} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
