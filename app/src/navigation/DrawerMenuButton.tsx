import { DrawerActions, useNavigation } from '@react-navigation/native';

import { HeaderIconButton } from '../components/ui';

/**
 * The drawer button for a navigator header.
 *
 * **Why it reads navigation itself** rather than taking an `onPress`: passing a
 * closure from inside `screenOptions` defines a new component type on every render,
 * which React reconciles by destroying and rebuilding the subtree — and
 * `react/no-unstable-nested-components` says so. Reading `useNavigation` here makes
 * this a stable module-scope component that `headerLeft` can reference directly.
 *
 * `DrawerActions.toggleDrawer()` bubbles to whichever ancestor is a drawer, so this
 * keeps working if a navigator is ever inserted between the tabs and the drawer —
 * unlike `navigation.getParent()`, which hard-codes one level.
 */
export function DrawerMenuButton({ tintColor }: { tintColor?: string }) {
  const navigation = useNavigation();

  return (
    <HeaderIconButton
      icon="menu"
      label="Open menu"
      tintColor={tintColor}
      onPress={() => navigation.dispatch(DrawerActions.toggleDrawer())}
    />
  );
}
