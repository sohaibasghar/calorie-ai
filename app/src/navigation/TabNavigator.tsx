import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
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
 */
export function TabNavigator() {
  return (
    <Tabs.Navigator screenOptions={{ headerShown: true }}>
      <Tabs.Screen name="Today" component={TodayScreen} />
      <Tabs.Screen name="Stats" component={StatsScreen} />
      <Tabs.Screen name="Capture" component={CaptureScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}
