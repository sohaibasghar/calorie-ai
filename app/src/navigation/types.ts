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

export type TabParamList = {
  Today: undefined;
  Stats: undefined;
  Capture: undefined;
  Profile: undefined;
};

export type DrawerParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  Settings: undefined;
  Goals: undefined;
  FoodDatabase: undefined;
  Export: undefined;
  Help: undefined;
  SignOut: undefined;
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
