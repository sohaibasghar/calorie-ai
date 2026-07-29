import { createDrawerNavigator } from '@react-navigation/drawer';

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
 */
export function AppDrawer() {
  return (
    <Drawer.Navigator screenOptions={{ headerShown: true }}>
      <Drawer.Screen
        name="Tabs"
        component={TabNavigator}
        options={{ title: 'CalorieAI', headerShown: false }}
      />
      <Drawer.Screen name="Settings" component={SettingsScreen} />
      <Drawer.Screen name="Goals" component={GoalsScreen} />
      <Drawer.Screen
        name="FoodDatabase"
        component={FoodDatabaseScreen}
        options={{ title: 'Food database' }}
      />
      <Drawer.Screen name="Export" component={ExportScreen} />
      <Drawer.Screen name="Help" component={HelpScreen} />
      <Drawer.Screen
        name="SignOut"
        component={SignOutScreen}
        options={{ title: 'Sign out' }}
      />
    </Drawer.Navigator>
  );
}
