import {
  NavigationContainer,
  type LinkingOptions,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { ActivityIndicator, StatusBar, Text, View } from 'react-native';

import { useAuthStore } from '../store/auth.store';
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
 * Placeholders for the two branches. `AuthStack` arrives with T054 and
 * `AppDrawer` with T063–T066; these exist so the three-state switch below is
 * complete and runnable at the end of the foundational phase, without creating
 * files a later task owns.
 */
function Placeholder({ label }: { label: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-surface p-6">
      <Text className="text-2xl font-semibold text-text-primary">{label}</Text>
      <Text className="text-center text-base text-text-secondary">
        Arrives with a later task in this feature.
      </Text>
    </View>
  );
}

function AuthPlaceholder() {
  return <Placeholder label="Sign in" />;
}

function AppPlaceholder() {
  return <Placeholder label="CalorieAI" />;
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
          <Stack.Screen name="App" component={AppPlaceholder} />
        ) : (
          <Stack.Screen name="Auth" component={AuthPlaceholder} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
