// Flat config. Enforces the layer boundaries from
// .specify/memory/constitution.md — Principle I (four layers), Principle 0
// (no cross-project imports), Principle XVIII (no Expo).
//
// The src/** rules below match no files until 001-foundation lands the
// directory skeleton. They are written now so the first file in each layer is
// born inside the boundary rather than retrofitted into it.
import rnConfigRaw from '@react-native/eslint-config/flat';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';

/**
 * @react-native/eslint-config@0.86.2 declares ESLint ^9 support, but the
 * eslint-plugin-ft-flow it bundles still calls context.getAllComments(), which
 * ESLint 9 removed — linting any .js file crashes the run. Flow is React
 * Native's own source-code concern; this project is TypeScript, so the Flow
 * plugin and its two rules are stripped out rather than worked around.
 *
 * Revisit when the upstream config bumps eslint-plugin-ft-flow.
 */
const rnConfig = rnConfigRaw.map(entry => {
  const next = { ...entry };
  if (next.plugins?.['ft-flow']) {
    const { 'ft-flow': _dropped, ...plugins } = next.plugins;
    next.plugins = plugins;
  }
  if (next.rules) {
    next.rules = Object.fromEntries(
      Object.entries(next.rules).filter(
        ([rule]) => !rule.startsWith('ft-flow/'),
      ),
    );
  }
  return next;
});

/** Constitution Principle 0 — app/ must never reach into backend/. */
const CROSS_PROJECT = {
  group: ['**/backend/**'],
  message:
    'Constitution Principle 0: app/ must not import from backend/. Share the API contract via openapi.json codegen (PRD §3.1), never by import.',
};

/** Constitution Principle XVIII — app/ is bare React Native CLI. */
const NO_EXPO = {
  group: ['expo', 'expo-*', 'expo/**', 'expo-*/**', '@expo/*'],
  message:
    'Constitution Principle XVIII: app/ is a bare React Native CLI project with committed android/ and ios/. Use the bare-RN equivalent (PRD §4 stack table).',
};

/** Constitution Principle VI — generated API types are not hand-written. */
const NO_HANDROLLED_CONTRACT = {
  group: ['**/api/generated', '**/api/generated.js'],
  message:
    'Import from src/lib/api/generated (no extension) — and never edit it; it is codegen output.',
};

export default [
  {
    ignores: [
      'node_modules/**',
      'vendor/**',
      'ios/Pods/**',
      'ios/build/**',
      'android/build/**',
      'android/app/build/**',
      'android/.gradle/**',
      'coverage/**',
      // Codegen output — owned by `npm run api:types`, not by a human.
      'src/lib/api/generated.ts',
    ],
  },

  ...rnConfig,

  // Formatting is prettier's job alone. This must come after rnConfig so it
  // wins on any stylistic rule.
  prettierConfig,

  // ---------------------------------------------------------------- repo-wide
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [CROSS_PROJECT, NO_EXPO, NO_HANDROLLED_CONTRACT] },
      ],
    },
  },

  // ------------------------------------------------- Principle I: four layers
  //
  // Two settings here are load-bearing, and getting either wrong makes the
  // whole rule set silently pass:
  //
  // 1. Patterns match the element's FOLDER path, not the file path, so they
  //    end in '/**' — a trailing '/**/*' demands one more segment than the
  //    folder has and silently matches nothing, dropping the file into the
  //    next broader element (or into no element at all).
  //    `partialMatch: false` then requires the whole folder path to match,
  //    so 'src/lib' cannot swallow 'src/lib/api'.
  // 2. `import/resolver` extensions — boundaries resolves imports through the
  //    node resolver, which only knows .js/.json. Without .ts/.tsx every
  //    internal import is reported as an unknown dependency.
  //
  // Element order matters: first match wins, so narrow patterns (src/lib/api)
  // must precede broad ones (src/lib).
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        node: { extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'] },
      },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'domain', partialMatch: false, pattern: 'src/domain/**' },
        { type: 'config', partialMatch: false, pattern: 'src/config/**' },
        {
          type: 'api-client',
          partialMatch: false,
          pattern: 'src/lib/api/**',
        },
        { type: 'lib', partialMatch: false, pattern: 'src/lib/**' },
        { type: 'store', partialMatch: false, pattern: 'src/store/**' },
        { type: 'theme', partialMatch: false, pattern: 'src/theme/**' },
        { type: 'ui', partialMatch: false, pattern: 'src/components/**' },
        {
          type: 'navigation',
          partialMatch: false,
          pattern: 'src/navigation/**',
        },
        {
          type: 'screen',
          partialMatch: false,
          pattern: 'src/features/*/screens/**',
        },
        {
          type: 'feature-hook',
          partialMatch: false,
          pattern: 'src/features/*/hooks/**',
        },
        {
          type: 'query-hook',
          partialMatch: false,
          pattern: 'src/features/*/api/**',
        },
        {
          type: 'service',
          partialMatch: false,
          pattern: 'src/features/*/services/**',
        },
        {
          type: 'feature-component',
          partialMatch: false,
          pattern: 'src/features/*/components/**',
        },
      ],
    },
    rules: {
      'boundaries/no-unknown-dependencies': 'error',
      // Forces every new directory under src/ to declare which layer it is.
      // This is what catches a misclassification instead of letting it pass.
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message:
            'Constitution Principle I: {{from.element.type}} may not import {{to.element.type}}.',
          policies: [
            {
              // A screen composes: one feature hook, UI, theme, types.
              // No axios, no query hooks, no services.
              from: { element: { type: 'screen' } },
              allow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'feature-hook',
                        'feature-component',
                        'ui',
                        'theme',
                        'domain',
                      ],
                    },
                  },
                },
              },
            },
            {
              // Orchestration: composes query hooks and services.
              from: { element: { type: 'feature-hook' } },
              allow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'query-hook',
                        'service',
                        'domain',
                        'store',
                        'lib',
                      ],
                    },
                  },
                },
              },
            },
            {
              // Fetch, cache, invalidate. No business rules.
              from: { element: { type: 'query-hook' } },
              allow: {
                to: {
                  element: {
                    types: { anyOf: ['api-client', 'domain', 'lib', 'config'] },
                  },
                },
              },
            },
            {
              // Pure TypeScript. Nothing but other pure TypeScript.
              from: { element: { types: { anyOf: ['service', 'domain'] } } },
              allow: {
                to: { element: { types: { anyOf: ['domain', 'service'] } } },
              },
            },
            {
              from: { element: { type: 'feature-component' } },
              allow: {
                to: {
                  element: { types: { anyOf: ['ui', 'theme', 'domain'] } },
                },
              },
            },
            {
              from: { element: { type: 'navigation' } },
              allow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'screen',
                        'ui',
                        'theme',
                        'store',
                        'lib',
                        'config',
                      ],
                    },
                  },
                },
              },
            },
            {
              from: { element: { type: 'ui' } },
              allow: { to: { element: { types: { anyOf: ['ui', 'theme'] } } } },
            },
            {
              from: { element: { type: 'api-client' } },
              allow: {
                to: {
                  element: {
                    // config for the base URL; the api client is the one place
                    // that needs to know where the server is.
                    types: { anyOf: ['api-client', 'lib', 'domain', 'config'] },
                  },
                },
              },
            },
            {
              from: { element: { type: 'lib' } },
              allow: {
                to: {
                  element: {
                    // api-client is itself under src/lib, so lib/query
                    // depending on lib/api is intra-layer, not a leak.
                    types: {
                      anyOf: ['lib', 'api-client', 'domain', 'store', 'config'],
                    },
                  },
                },
              },
            },
            {
              from: { element: { type: 'store' } },
              allow: {
                to: {
                  // The store hands the api client its session accessors, so it
                  // depends on the client rather than the reverse — which is what
                  // keeps the client free of a store import and testable alone.
                  element: {
                    types: { anyOf: ['domain', 'lib', 'api-client', 'config'] },
                  },
                },
              },
            },
            {
              from: { element: { type: 'theme' } },
              allow: { to: { element: { type: 'theme' } } },
            },
            {
              // Build-time env. Reads '@env' and validates it; imports nothing
              // else. Deliberately NOT reachable from domain or services —
              // pure code takes its inputs as arguments.
              from: { element: { type: 'config' } },
              allow: { to: { element: { type: 'config' } } },
            },
          ],
        },
      ],
    },
  },

  // Screens: the enforceable test is "one feature hook and nothing else".
  {
    files: ['src/**/screens/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            CROSS_PROJECT,
            NO_EXPO,
            NO_HANDROLLED_CONTRACT,
            {
              group: ['axios', '@tanstack/react-query', '**/lib/api/**'],
              message:
                'Constitution Principle I: screens import exactly one feature hook, plus UI components and types. Move data access into features/<x>/api and orchestration into features/<x>/hooks.',
            },
          ],
        },
      ],
    },
  },

  // Pure layer: no React, no React Native, no I/O. This is what keeps the
  // nutrition math and safety rails testable in milliseconds.
  {
    files: ['src/domain/**/*.ts', 'src/features/*/services/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            CROSS_PROJECT,
            NO_EXPO,
            {
              group: [
                'react',
                'react/**',
                'react-native',
                'react-native-*',
                '@react-native/**',
                '@react-navigation/**',
                'axios',
                '@tanstack/**',
                'zustand',
                'zustand/**',
                '@shopify/**',
              ],
              message:
                'Constitution Principle I: src/domain and services are pure TypeScript — no React, React Native, or I/O imports. Code that needs a renderer to test stops being tested.',
            },
          ],
        },
      ],
    },
  },

  // Test files may reach anywhere; boundaries are a production-code concern.
  {
    files: [
      '**/*.{spec,test}.{js,ts,tsx}',
      '**/__tests__/**/*.{js,ts,tsx}',
      '**/__fixtures__/**/*',
      '**/__mocks__/**/*',
    ],
    rules: {
      'boundaries/element-types': 'off',
      'boundaries/no-unknown': 'off',
      'boundaries/no-unknown-files': 'off',
    },
  },

  // CommonJS config files at the project root (metro, babel, jest).
  {
    files: ['*.{js,cjs}', '.*.{js,cjs}'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { 'no-undef': 'off' },
  },

  // ESM: this file, plus the node-side scripts run by `npm run verify`.
  {
    files: ['*.mjs', 'scripts/**/*.mjs'],
    languageOptions: { sourceType: 'module', ecmaVersion: 'latest' },
    rules: {
      // Node globals (process, console). @types/node is deliberately not
      // installed — it would override RN's own global types.
      'no-undef': 'off',
    },
  },
];
