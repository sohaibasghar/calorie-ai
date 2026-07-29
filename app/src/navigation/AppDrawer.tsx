import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerItem,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';

import { navigatorIcon, type IconName } from '../components/ui';
import { TabNavigator } from './TabNavigator';
import type { DrawerParamList, DrawerRouteName } from './types';

const Drawer = createDrawerNavigator<DrawerParamList>();

type DrawerEntry = {
  route: DrawerRouteName;
  label: string;
  icon: IconName;
};

/**
 * The occasional destinations (FR-018), in the order they are offered.
 *
 * A plain list rather than a set of `Drawer.Screen`s, because these are no longer
 * drawer screens — they are tab routes the drawer navigates into, which is what
 * keeps the tab bar on screen. The screens themselves are registered in
 * TabNavigator.
 *
 * None of these appears in the tab bar and none of the tabs appears here — the
 * duplication FR-018 forbids is the one that makes an app feel unsure of itself.
 */
const ENTRIES: readonly DrawerEntry[] = [
  { route: 'Goals', label: 'Goals', icon: 'goals' },
  { route: 'FoodDatabase', label: 'Food database', icon: 'foodDatabase' },
  { route: 'Export', label: 'Export', icon: 'export' },
  { route: 'Help', label: 'Help', icon: 'help' },
  { route: 'Settings', label: 'Settings', icon: 'settings' },
  { route: 'SignOut', label: 'Sign out', icon: 'signOut' },
];

/**
 * Reads the focused route out of the nested tab navigator.
 *
 * The drawer's own state has exactly one route now, so `props.state` cannot say
 * which destination is showing — that lives in the nested tab state hanging off it.
 * Without this the drawer would highlight nothing at all.
 *
 * The nested state is undefined until the tab navigator has mounted and reported
 * up, so the first render legitimately has no answer.
 */
function focusedTabRoute(
  state: DrawerContentComponentProps['state'],
): string | undefined {
  const nested = state.routes[state.index]?.state;
  if (!nested || typeof nested.index !== 'number') {
    return undefined;
  }
  return nested.routes[nested.index]?.name;
}

function AppDrawerContent(props: DrawerContentComponentProps) {
  const focused = focusedTabRoute(props.state);

  return (
    <DrawerContentScrollView {...props}>
      {ENTRIES.map(entry => (
        <DrawerItem
          key={entry.route}
          label={entry.label}
          // DrawerItem calls `icon` as a function with the resolved colour, so the
          // glyph is themed by React Navigation and this file names no colour
          // (constitution XVI).
          icon={navigatorIcon(entry.icon)}
          focused={focused === entry.route}
          onPress={() => {
            // Navigates into the nested tab route rather than to a drawer sibling.
            // That is the whole point: the tab navigator stays mounted, so its bar
            // stays on screen.
            props.navigation.navigate('Tabs', { screen: entry.route });

            // **And closes the drawer by hand.** A drawer closes itself when its
            // own focused route changes; here it never does — `Tabs` is the only
            // drawer screen, so every item navigates to the route already focused
            // and the drawer just sits there open over the screen it opened.
            props.navigation.closeDrawer();
          }}
        />
      ))}
    </DrawerContentScrollView>
  );
}

/**
 * Holds the tab navigator and nothing else.
 *
 * `headerShown: false` because the header belongs to the tab navigator now — every
 * signed-in screen is a tab screen, and two headers would stack.
 *
 * **There is deliberately no "Home" entry.** It used to point at the tab group, but
 * the tab bar is now visible on every screen including these six, so tapping a tab
 * is already the way back. An entry duplicating that would be the FR-018 problem in
 * miniature.
 */
export function AppDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={AppDrawerContent}
      screenOptions={{ headerShown: false }}
    >
      <Drawer.Screen name="Tabs" component={TabNavigator} />
    </Drawer.Navigator>
  );
}
