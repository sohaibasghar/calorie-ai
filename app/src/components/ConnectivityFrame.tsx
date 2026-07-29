import { onlineManager } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { OfflineBanner } from './OfflineBanner';

/**
 * Puts the offline banner above the navigator without breaking safe areas.
 *
 * **The problem this solves:** a banner in normal flow above the navigator pushes
 * the navigator down, but React Navigation's header derives its top padding from
 * the safe-area *frame*, not from where it actually sits — so it adds the notch
 * inset a second time and leaves a visible gap under the banner.
 *
 * So while the banner is showing, it consumes the top inset and children are
 * given `top: 0`. The notch is accounted for exactly once, by whichever element
 * is genuinely at the top of the screen. When online the context is passed
 * through untouched, so there is no behaviour to get wrong in the normal case.
 *
 * The alternative — floating the banner over the header — was rejected because it
 * covers the screen title for as long as connectivity is down, which can be
 * minutes.
 */
export function ConnectivityFrame({ children }: PropsWithChildren) {
  const [online, setOnline] = useState(() => onlineManager.isOnline());
  const insets = useSafeAreaInsets();

  useEffect(() => onlineManager.subscribe(setOnline), []);

  const shifted = useMemo(() => ({ ...insets, top: 0 }), [insets]);

  if (online) {
    return <>{children}</>;
  }

  return (
    <View className="flex-1">
      <OfflineBanner />
      <SafeAreaInsetsContext.Provider value={shifted}>
        {children}
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}
