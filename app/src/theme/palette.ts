/**
 * Raw colour scales. **No component may import this file** (Principle XVI).
 *
 * These are values without meaning: `slate[900]` says nothing about what it is
 * for. Meaning is assigned once, per appearance, in semantic.ts. Components
 * consume only the semantic roles, which is what makes "renders correctly in
 * both appearances" checkable by reading one file instead of every screen.
 */
export const palette = {
  slate: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617',
  },
  green: { 400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 700: '#15803d' },
  red: { 400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c' },
  amber: { 400: '#fbbf24', 500: '#f59e0b', 600: '#d97706' },
  white: '#ffffff',
  black: '#000000',
} as const;
