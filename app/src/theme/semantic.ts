import { palette } from './palette';

/**
 * **The only place the light-to-dark mapping exists** (Principle XVI).
 *
 * A component writes `bg-surface` or `text-primary` and is correct in both
 * appearances by construction. It never writes `bg-slate-900`, never writes a
 * `dark:` variant of its own, and never branches on the current appearance.
 *
 * `src/theme/tokens.css` is generated from this file by
 * `npm run build:tokens` and is what NativeWind actually reads. Editing the
 * generated file directly will be overwritten; edit here.
 *
 * Every role MUST be present in both maps. The type below enforces that — a
 * role added to `light` and forgotten in `dark` fails typecheck rather than
 * rendering as transparent at runtime.
 */
const light = {
  // Surfaces
  surface: palette.white,
  'surface-raised': palette.white,
  'surface-sunken': palette.slate[50],
  // Text
  'text-primary': palette.slate[900],
  'text-secondary': palette.slate[600],
  // slate[400] on white is 2.56:1 — below AA. `npm run check:contrast` rejects it.
  'text-muted': palette.slate[500],
  // Lines
  border: palette.slate[200],
  'border-strong': palette.slate[300],
  // Intent
  // green[600] is the brand green, but white on it is only 3.30:1 and it is also
  // used as text on a surface. green[700] clears AA in both directions.
  accent: palette.green[700],
  'accent-text': palette.white,
  danger: palette.red[600],
  'danger-text': palette.white,
  warning: palette.amber[600],
  // Amber is light: white on it is only 3.19:1, so warning text is dark in
  // *both* appearances — which is why it is a paired role of its own.
  'warning-text': palette.slate[950],
  // Feedback
  skeleton: palette.slate[200],
  overlay: 'rgba(2, 6, 23, 0.5)',
} as const;

export type SemanticRole = keyof typeof light;

const dark: Record<SemanticRole, string> = {
  surface: palette.slate[950],
  'surface-raised': palette.slate[900],
  'surface-sunken': palette.black,
  'text-primary': palette.slate[50],
  'text-secondary': palette.slate[300],
  'text-muted': palette.slate[400],
  border: palette.slate[800],
  'border-strong': palette.slate[700],
  accent: palette.green[400],
  'accent-text': palette.slate[950],
  danger: palette.red[400],
  'danger-text': palette.slate[950],
  warning: palette.amber[400],
  'warning-text': palette.slate[950],
  skeleton: palette.slate[800],
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const semantic = { light, dark } as const;

export type Appearance = keyof typeof semantic;

export const SEMANTIC_ROLES = Object.keys(light) as SemanticRole[];

/**
 * `src/theme/roles.cjs` repeats these names, because a Tailwind config cannot
 * import TypeScript. `npm run check:tokens` fails the build if the two lists
 * disagree — the same drift-guard pattern as check:env, and for the same reason:
 * a role present in one and missing from the other resolves to an undefined CSS
 * variable, which renders as transparent and looks like a styling mistake rather
 * than a missing definition.
 */
