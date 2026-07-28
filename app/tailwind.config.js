const { SEMANTIC_ROLES } = require('./src/theme/roles.cjs');

/**
 * Tailwind is pinned to 3.4.x, not 4.x. NativeWind 4's peer range admits v4
 * numerically, but v4 replaced this file with CSS-first configuration and
 * NativeWind still consumes a JS config and preset. See research.md §2.
 *
 * Colours resolve to CSS variables rather than literals. The variables are set
 * at runtime by ThemeProvider via NativeWind's `vars()`, from the single
 * light/dark mapping in src/theme/semantic.ts. That is what lets a component
 * write `bg-surface` and be correct in both appearances without ever writing a
 * `dark:` variant or branching on the appearance (constitution XVI).
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // 'class' rather than 'media': this is what lets colorScheme.set() take
  // effect. With 'media' or unset, NativeWind follows the OS only and the in-app
  // preference silently does nothing. See research.md §13.
  darkMode: 'class',
  theme: {
    extend: {
      colors: Object.fromEntries(
        SEMANTIC_ROLES.map(role => [role, `var(--color-${role})`]),
      ),
    },
  },
  plugins: [],
};
