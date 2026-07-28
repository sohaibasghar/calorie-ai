/**
 * @format
 */

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// NativeWind's compiled stylesheet. Imported once, here, and nowhere else.
import './src/theme/global.css';

import { queryClient } from './src/lib/query/client';
import { mmkvPersister } from './src/lib/query/persister';
import { setupQueryLifecycle } from './src/lib/query/setup';
import { connectAuthToApiClient } from './src/store/auth.store';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ThemeProvider } from './src/theme';

/**
 * Wires the API client to the auth store before the first request can happen.
 * Module scope rather than an effect: an effect runs after the first render, and
 * a query fired during that render would go out without an Authorization header.
 */
connectAuthToApiClient();

function App() {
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
            Appearance is hard-coded to light until T083–T088 add the persisted
            preference. ThemeProvider is already the single place the light/dark
            mapping is applied, so that task changes this one prop and nothing
            else (constitution XVI).
          */}
          <ThemeProvider appearance="light">
            <RootNavigator appearance="light" />
          </ThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
