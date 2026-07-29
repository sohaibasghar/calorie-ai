import { createDrawerNavigator } from '@react-navigation/drawer';

import { navigatorIcon } from '../components/ui';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import {
  ExportScreen,
  FoodDatabaseScreen,
  GoalsScreen,
  HelpScreen,
} from './placeholders';
import { SignOutScreen } from './SignOutScreen';
import { TabNavigator } from './TabNavigator';
import type { DrawerParamList } from './types';

const Drawer = createDrawerNavigator<DrawerParamList>();

/**
 * The occasional destinations (FR-018), with the daily tabs nested inside.
 *
 * None of these appears in the tab bar and none of the tabs appears here — the
 * duplication FR-018 forbids is the one that makes an app feel unsure of itself.
 *
 * Icons come from `navigatorIcon`, which hands React Navigation's themed `color`
 * straight to the glyph — so a drawer icon is correct in both appearances without
 * this file naming a colour (constitution XVI).
 */
export function AppDrawer() {
  return (
    <Drawer.Navigator screenOptions={{ headerShown: true }}>
      <Drawer.Screen
        name="Tabs"
        component={TabNavigator}
        options={{
          title: 'CalorieAI',
          headerShown: false,
          drawerIcon: navigatorIcon('home'),
        }}
      />
      <Drawer.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ drawerIcon: navigatorIcon('settings') }}
      />
      <Drawer.Screen
        name="Goals"
        component={GoalsScreen}
        options={{ drawerIcon: navigatorIcon('goals') }}
      />
      <Drawer.Screen
        name="FoodDatabase"
        component={FoodDatabaseScreen}
        options={{
          title: 'Food database',
          drawerIcon: navigatorIcon('foodDatabase'),
        }}
      />
      <Drawer.Screen
        name="Export"
        component={ExportScreen}
        options={{ drawerIcon: navigatorIcon('export') }}
      />
      <Drawer.Screen
        name="Help"
        component={HelpScreen}
        options={{ drawerIcon: navigatorIcon('help') }}
      />
      <Drawer.Screen
        name="SignOut"
        component={SignOutScreen}
        options={{ title: 'Sign out', drawerIcon: navigatorIcon('signOut') }}
      />
    </Drawer.Navigator>
  );
}
