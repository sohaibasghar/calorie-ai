import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { navigatorIcon } from '../components/ui';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { DrawerMenuButton } from './DrawerMenuButton';
import { CaptureScreen, StatsScreen, TodayScreen } from './placeholders';
import type { TabParamList } from './types';

const Tabs = createBottomTabNavigator<TabParamList>();

/**
 * **Exactly four** daily destinations (FR-017): today's log, statistics, capture,
 * profile.
 *
 * The four-versus-drawer split is settled here rather than left to grow: tabs are
 * what someone touches every day, the drawer is occasional. Nothing appears in
 * both (FR-018), which is the rule that stops the shell reading as indecision.
 *
 * Bottom insets are handled by the tab bar itself, so screens inside pass
 * `edges={{ bottom: false }}` — otherwise the padding doubles above the bar.
 *
 * Every tab carries an icon **and** its label. Icon-only tabs save a few pixels
 * and cost recognisability — "Capture" is obvious as a camera, "Stats" is not
 * obvious as anything.
 *
 * **Every tab header carries the drawer button.** The drawer is otherwise only
 * reachable by an edge swipe, which is invisible — someone who lives in the tabs
 * would have no reason to believe Settings, Goals, or Sign out exist at all. The
 * drawer's own screens get this button from the drawer navigator, but the tabs are
 * nested inside a drawer screen with `headerShown: false`, so the header here is
 * the tab navigator's and has to add it.
 */
export function TabNavigator() {
  return (
    <Tabs.Navigator
      screenOptions={{ headerShown: true, headerLeft: DrawerMenuButton }}
    >
      <Tabs.Screen
        name="Today"
        component={TodayScreen}
        options={{ tabBarIcon: navigatorIcon('today') }}
      />
      <Tabs.Screen
        name="Stats"
        component={StatsScreen}
        options={{ tabBarIcon: navigatorIcon('stats') }}
      />
      <Tabs.Screen
        name="Capture"
        component={CaptureScreen}
        options={{ tabBarIcon: navigatorIcon('capture') }}
      />
      <Tabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: navigatorIcon('profile') }}
      />
    </Tabs.Navigator>
  );
}
