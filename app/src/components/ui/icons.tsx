import {
  Apple,
  CalendarDays,
  Camera,
  ChartColumn,
  CircleQuestionMark,
  Download,
  House,
  LogOut,
  Menu,
  Settings,
  Target,
  User,
  type LucideIcon,
} from 'lucide-react-native';

/**
 * The app's icon set, named by **what each icon means here** rather than by what
 * it depicts.
 *
 * Two reasons for the aliasing rather than importing from `lucide-react-native`
 * at each call site:
 *
 * - It is the one place that lists every icon the app uses, so swapping the
 *   library — or a single glyph — is a change to this file and nothing else.
 * - lucide renames icons between releases (`HelpCircle` became
 *   `CircleQuestionMark`, `BarChart3` became `ChartColumn`). A rename then breaks
 *   one import here instead of every navigator.
 *
 * Icons take colour from a `color` prop, so they are given React Navigation's
 * themed colour and never a literal (constitution XVI). Nothing here branches on
 * the appearance.
 */
export const Icons = {
  // Tabs
  today: CalendarDays,
  stats: ChartColumn,
  capture: Camera,
  profile: User,

  // Chrome
  menu: Menu,

  // Drawer
  home: House,
  settings: Settings,
  goals: Target,
  foodDatabase: Apple,
  export: Download,
  help: CircleQuestionMark,
  signOut: LogOut,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof Icons;

/**
 * The shape React Navigation passes to `tabBarIcon` and `drawerIcon`. Declared
 * here so a navigator does not have to restate it, and `focused` is deliberately
 * unused — the active state is already carried by `color`, and drawing it twice
 * reads as two competing signals.
 */
export type NavigatorIconProps = { color: string; size: number };

/**
 * Builds the render function a navigator's `tabBarIcon`/`drawerIcon` expects.
 *
 * A factory rather than a component so the arrow function in the navigator stays
 * a one-liner, and so the icon choice sits next to the route name where it can be
 * read at a glance.
 */
export function navigatorIcon(name: IconName) {
  const Icon = Icons[name];
  return function NavigatorIcon({ color, size }: NavigatorIconProps) {
    return <Icon color={color} size={size} />;
  };
}
