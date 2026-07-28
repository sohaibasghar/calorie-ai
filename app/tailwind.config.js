/**
 * Tailwind is pinned to 3.4.x, not 4.x. NativeWind 4's peer range admits v4
 * numerically, but v4 replaced this file with CSS-first configuration and
 * NativeWind still consumes a JS config and preset. See
 * specs/001-foundation/research.md §2.
 *
 * Semantic colour roles are wired in here in T027. Components reference those
 * roles only — never the raw palette, never a `dark:` variant of their own
 * (constitution XVI).
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // 'class' rather than 'media': this is what enables colorScheme.set() to take
  // effect. With 'media' or unset, NativeWind follows the OS only and the
  // in-app preference silently does nothing. See research.md §13.
  darkMode: 'class',
  theme: { extend: {} },
  plugins: [],
};
