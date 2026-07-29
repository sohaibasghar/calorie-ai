import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';

import { navigatorIcon } from '../components/ui';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { DrawerMenuButton } from './DrawerMenuButton';
import {
  CaptureScreen,
  ExportScreen,
  FoodDatabaseScreen,
  GoalsScreen,
  HelpScreen,
  StatsScreen,
  TodayScreen,
} from './placeholders';
import { SignOutScreen } from './SignOutScreen';
import type { TabParamList } from './types';

const Tabs = createBottomTabNavigator<TabParamList>();

/**
 * Keeps a route out of the tab bar while leaving it a tab screen.
 *
 * **`display: 'none'`, not `tabBarButton: () => null`.** Returning no button still
 * leaves the item in the bar's flex layout, so the bar divides itself into ten
 * slots and the four real tabs are crammed into the leftmost four with their labels
 * truncated to "Cap…" and "Prof…". Removing the item from layout is what actually
 * gives the four tabs the whole bar.
 *
 * Declared once at module scope rather than inline in `options`, so the object
 * identity is stable across renders.
 */
const HIDDEN_FROM_BAR: BottomTabNavigationOptions = {
  tabBarItemStyle: { display: 'none' },
};

/**
 * **Exactly four destinations in the bar** (FR-017): today's log, statistics,
 * capture, profile. The drawer's six occupy the same navigator but are hidden from
 * the bar (FR-018 — nothing is offered in both places).
 *
 * **Why the drawer's destinations live here.** A drawer screen is a sibling of this
 * navigator, so opening one unmounts the tabs and the bar goes with them. Nesting
 * them as hidden tab routes is what keeps the bar on screen everywhere: the bar is
 * part of this navigator, so it stays mounted while the screen above it changes.
 *
 * The trade-off, stated plainly: these are tab routes, so going back from Settings
 * returns to the previously focused tab rather than unwinding a push. That is
 * tab-switch behaviour, not stack behaviour, and it is the cost of a bar that never
 * disappears.
 *
 * Bottom insets are handled by the tab bar itself, so screens inside pass
 * `edges={{ bottom: false }}` — otherwise the padding doubles above the bar.
 *
 * Every tab carries an icon **and** its label. Icon-only tabs save a few pixels and
 * cost recognisability — "Capture" is obvious as a camera, "Stats" is not obvious as
 * anything.
 *
 * **Every header carries the drawer button.** The drawer is otherwise only reachable
 * by an edge swipe, which is invisible — someone who lives in the tabs would have no
 * reason to believe Settings, Goals, or Sign out exist at all.
 */
export function TabNavigator() {
  return (
    <Tabs.Navigator
      initialRouteName="Today"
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

      {/* Offered by the drawer, not by the bar. */}
      <Tabs.Screen
        name="Settings"
        component={SettingsScreen}
        options={HIDDEN_FROM_BAR}
      />
      <Tabs.Screen
        name="Goals"
        component={GoalsScreen}
        options={HIDDEN_FROM_BAR}
      />
      <Tabs.Screen
        name="FoodDatabase"
        component={FoodDatabaseScreen}
        options={{ ...HIDDEN_FROM_BAR, title: 'Food database' }}
      />
      <Tabs.Screen
        name="Export"
        component={ExportScreen}
        options={HIDDEN_FROM_BAR}
      />
      <Tabs.Screen
        name="Help"
        component={HelpScreen}
        options={HIDDEN_FROM_BAR}
      />
      <Tabs.Screen
        name="SignOut"
        component={SignOutScreen}
        options={{ ...HIDDEN_FROM_BAR, title: 'Sign out' }}
      />
    </Tabs.Navigator>
  );
}
