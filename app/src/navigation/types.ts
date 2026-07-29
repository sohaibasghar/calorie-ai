import type { NavigatorScreenParams } from '@react-navigation/native';

/**
 * Param lists for every navigator. Typed centrally so a screen cannot navigate
 * to a route that does not exist, or omit a required param.
 *
 * Deep links are configured explicitly in RootNavigator — with React Navigation
 * they do not fall out of a file tree the way they would with a file-based router
 * (PRD §5).
 */
export type AuthStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: { email?: string } | undefined;
};

/**
 * **Every signed-in destination is a tab route**, including the ones reached from
 * the drawer.
 *
 * The four daily destinations appear in the tab bar; the six occasional ones are
 * hidden from it and opened from the drawer. They live here rather than as sibling
 * drawer screens because a drawer screen replaces the tab navigator entirely,
 * which takes the tab bar off screen — and the tab bar has to stay put on every
 * screen.
 *
 * FR-018 still holds: no destination appears in both the tab bar and the drawer.
 * "Which navigator owns the screen" and "where it is offered" are separate
 * questions, and this splits them.
 */
export type TabParamList = {
  // In the bar (FR-017)
  Today: undefined;
  Stats: undefined;
  Capture: undefined;
  Profile: undefined;

  // Hidden from the bar, offered in the drawer (FR-018)
  Settings: undefined;
  Goals: undefined;
  FoodDatabase: undefined;
  Export: undefined;
  Help: undefined;
  SignOut: undefined;
};

/** Route names the drawer offers. A subset of the tab routes, by construction. */
export type DrawerRouteName = Extract<
  keyof TabParamList,
  'Settings' | 'Goals' | 'FoodDatabase' | 'Export' | 'Help' | 'SignOut'
>;

/**
 * The drawer now holds a single screen — the tab navigator. Its items are drawn by
 * a custom `drawerContent` that navigates into the nested tab routes.
 */
export type DrawerParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  App: NavigatorScreenParams<DrawerParamList>;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
