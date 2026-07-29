#!/usr/bin/env node
/**
 * Fails the build when a text-on-background pair in either appearance falls below
 * the WCAG AA contrast ratio (SC-016).
 *
 * **Why a script and not a jest test:** the pairs are declared here, in one place,
 * alongside the ratio they must meet — the same reason check-env-example.mjs and
 * check-tokens.mjs are scripts. It also keeps `@types/node` out of the app's
 * TypeScript program, which would override React Native's globals.
 *
 * This is a property of the token set — a fixed list of pairs checked once — not
 * of every screen, which is what makes it worth enforcing even though this release
 * sets no broader accessibility baseline (research §13).
 *
 * The pairs are read from src/theme/semantic.ts by parsing, not importing: the
 * file is TypeScript and this is plain node. Values come from palette.ts the same
 * way. A parse failure is a hard error rather than a skip, so this cannot quietly
 * stop checking anything.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const themeDir = join(here, '..', 'src', 'theme');

/** Text role → the surface role it is drawn on. */
const PAIRS = [
  ['text-primary', 'surface'],
  ['text-primary', 'surface-raised'],
  ['text-primary', 'surface-sunken'],
  ['text-secondary', 'surface'],
  ['text-secondary', 'surface-raised'],
  ['text-muted', 'surface'],
  ['text-muted', 'surface-raised'],
  ['accent-text', 'accent'],
  ['danger-text', 'danger'],
  ['warning-text', 'warning'],
  // The danger text colour is also used directly on a surface, for field errors.
  ['danger', 'surface'],
  ['danger', 'surface-raised'],
  ['accent', 'surface'],
  ['accent', 'surface-raised'],
];

/**
 * 4.5:1 is the AA threshold for body text. Roles used only at >=18pt semibold
 * would qualify for 3:1, but nothing here relies on that — a role can be reused
 * at a smaller size later, and then the exemption is silently wrong.
 */
const MIN_RATIO = 4.5;

function fail(message) {
  console.error(`check:contrast — ${message}`);
  process.exit(1);
}

/** Flattens palette.ts into { 'slate.900': '#0f172a', white: '#ffffff', ... }. */
function readPalette() {
  const source = readFileSync(join(themeDir, 'palette.ts'), 'utf8');
  const values = new Map();
  let group = null;

  for (const line of source.split('\n')) {
    const groupOpen = /^\s{2}(\w+):\s*\{\s*$/.exec(line);
    if (groupOpen) {
      group = groupOpen[1];
      continue;
    }
    if (/^\s{2}\}/.test(line)) {
      group = null;
    }

    // Both `50: '#f8fafc',` inside a group and one-line groups like
    // `green: { 400: '#4ade80', 500: '#22c55e' },`.
    const inlineGroup = /^\s{2}(\w+):\s*\{(.+)\},\s*$/.exec(line);
    if (inlineGroup) {
      for (const [, key, hex] of inlineGroup[2].matchAll(
        /(\w+):\s*'(#[0-9a-fA-F]{6})'/g,
      )) {
        values.set(`${inlineGroup[1]}.${key}`, hex);
      }
      continue;
    }

    for (const [, key, hex] of line.matchAll(/(\w+):\s*'(#[0-9a-fA-F]{6})'/g)) {
      values.set(group ? `${group}.${key}` : key, hex);
    }
  }

  if (values.size === 0) {
    fail('could not parse any colours out of src/theme/palette.ts.');
  }
  return values;
}

/**
 * Reads one appearance map out of semantic.ts.
 *
 * Resolves `palette.slate[900]` references and literal strings. An `rgba(...)`
 * value (the overlay) is skipped — it is not a text pair and compositing it would
 * need the layer beneath.
 */
function readAppearance(source, name, palette) {
  // Matches both `const light = {` and the annotated
  // `const dark: Record<SemanticRole, string> = {`.
  const declaration = new RegExp(`const ${name}\\b[^=]*=\\s*\\{`).exec(source);
  if (!declaration) {
    fail(`could not find the '${name}' map in src/theme/semantic.ts.`);
  }
  const start = declaration.index;
  const end = source.indexOf('\n}', start);
  const body = source.slice(start, end);

  const roles = new Map();
  for (const [, rawKey, expression] of body.matchAll(
    /^\s{2}'?([\w-]+)'?:\s*(.+?),\s*$/gm,
  )) {
    const paletteRef = /^palette\.(\w+)(?:\[(\w+)\])?$/.exec(expression);
    if (paletteRef) {
      const key = paletteRef[2]
        ? `${paletteRef[1]}.${paletteRef[2]}`
        : paletteRef[1];
      const hex = palette.get(key);
      if (!hex) {
        fail(
          `${name}.${rawKey} references palette.${key}, which is not defined.`,
        );
      }
      roles.set(rawKey, hex);
      continue;
    }

    const literal = /^'(#[0-9a-fA-F]{6})'$/.exec(expression);
    if (literal) {
      roles.set(rawKey, literal[1]);
    }
  }

  if (roles.size === 0) {
    fail(`parsed no roles out of the '${name}' map.`);
  }
  return roles;
}

function channel(component) {
  const c = component / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  const [lighter, darker] = a > b ? [a, b] : [b, a];
  return (lighter + 0.05) / (darker + 0.05);
}

const palette = readPalette();
const source = readFileSync(join(themeDir, 'semantic.ts'), 'utf8');
const maps = {
  light: readAppearance(source, 'light', palette),
  dark: readAppearance(source, 'dark', palette),
};

const failures = [];
const rows = [];

for (const [appearance, roles] of Object.entries(maps)) {
  for (const [text, surface] of PAIRS) {
    const foreground = roles.get(text);
    const background = roles.get(surface);

    if (!foreground || !background) {
      fail(
        `${appearance}: pair ${text} on ${surface} references a role that is not in the map.`,
      );
    }

    const value = ratio(foreground, background);
    rows.push(
      `${appearance.padEnd(5)} ${text.padEnd(15)} on ${surface.padEnd(15)} ${value.toFixed(2)}:1`,
    );
    if (value < MIN_RATIO) {
      failures.push(
        `${appearance}: ${text} (${foreground}) on ${surface} (${background}) is ${value.toFixed(2)}:1, below ${MIN_RATIO}:1`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error('check:contrast — pairs below WCAG AA (SC-016):\n');
  for (const failure of failures) {
    console.error(`  - ${failure}`);
  }
  console.error(
    '\nAdjust the palette step used by the role in src/theme/semantic.ts.',
  );
  process.exit(1);
}

console.log(`check:contrast — ${rows.length} pairs at or above ${MIN_RATIO}:1`);
for (const row of rows) {
  console.log(`  ${row}`);
}
