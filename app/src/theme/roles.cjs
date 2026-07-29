/**
 * The semantic role names, in CommonJS so tailwind.config.js can require them.
 *
 * Deliberately names only — the light/dark *values* live in semantic.ts, which
 * remains the single mapping location (constitution XVI). This file exists
 * because a Tailwind config cannot import TypeScript.
 *
 * src/theme/semantic.ts asserts at typecheck time that these two lists agree,
 * so adding a role in one place and forgetting the other fails the build rather
 * than rendering as a missing colour.
 */
const SEMANTIC_ROLES = [
  'surface',
  'surface-raised',
  'surface-sunken',
  'text-primary',
  'text-secondary',
  'text-muted',
  'border',
  'border-strong',
  'accent',
  'accent-text',
  'danger',
  'danger-text',
  'warning',
  'warning-text',
  'skeleton',
  'overlay',
];

module.exports = { SEMANTIC_ROLES };
