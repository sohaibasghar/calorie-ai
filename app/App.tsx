/**
 * @format
 */

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useColorScheme } from 'nativewind';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// NativeWind's compiled stylesheet. Imported once, here, and nowhere else.
import './src/theme/global.css';

import { ConnectivityFrame } from './src/components/ConnectivityFrame';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { ToastHost } from './src/components/ToastHost';
import { queryClient } from './src/lib/query/client';
import { mmkvPersister } from './src/lib/query/persister';
import { setupQueryLifecycle } from './src/lib/query/setup';
import { applyStoredAppearance } from './src/store/appearance.store';
import { connectAuthToApiClient } from './src/store/auth.store';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ThemeProvider } from './src/theme';

/**
 * Wires the API client to the auth store before the first request can happen.
 * Module scope rather than an effect: an effect runs after the first render, and
 * a query fired during that render would go out without an Authorization header.
 */
connectAuthToApiClient();

/**
 * Applies the stored appearance preference **before the first render**, from a
 * synchronous MMKV read — so no frame is ever drawn in the wrong appearance
 * (FR-033). An effect would run after that first frame, which is precisely the
 * flash this avoids.
 */
applyStoredAppearance();

function App() {
  /**
   * The *resolved* appearance, from NativeWind. While the preference is `system`
   * this follows the device with no restart and no listener of ours (FR-034);
   * the store holds the preference, NativeWind resolves it.
   */
  const { colorScheme } = useColorScheme();
  const appearance = colorScheme ?? 'light';

  useEffect(() => {
    // Without this, refetch-on-focus and offline pausing silently do nothing —
    // they default to browser events that do not exist here (PRD §4).
    return setupQueryLifecycle();
  }, []);

  return (
    <GestureHandlerRootView className="flex-1">
      <SafeAreaProvider>
        {/*
          Query cache only. `persistOptions` deliberately carries no mutation
          persistence and mutation resumption is not used: constitution XIV
          descoped offline writes, and a half-built write queue replays days late
          (see src/lib/query/persister.ts).
        */}
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: mmkvPersister }}
        >
          {/*
            One resolved value feeds the token variables, the navigator theme, and
            the status bar. Passing it from a single place is what stops the chrome
            disagreeing with the content — the usual way a half-applied dark mode
            ships (research §13).
          */}
          <ThemeProvider appearance={appearance}>
            {/*
              Order matters. ErrorBoundary is outermost so a render failure
              anywhere below shows the recovery screen rather than a blank one
              (FR-026), but it is *inside* ThemeProvider so that screen is
              themed. ToastHost sits above the navigator so a failure message
              survives navigation (FR-025). ConnectivityFrame wraps the
              navigator rather than living inside a screen, so the offline
              banner stays visible everywhere while connectivity is down
              (FR-023).
            */}
            <ErrorBoundary>
              <ToastHost>
                <ConnectivityFrame>
                  <RootNavigator appearance={appearance} />
                </ConnectivityFrame>
              </ToastHost>
            </ErrorBoundary>
          </ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
