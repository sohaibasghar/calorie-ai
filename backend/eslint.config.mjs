// @ts-check
// Flat config. Enforces the constitution's server-side principles:
// 0 (no cross-project imports), VIII (dependencies point inward — no SDK reached
// for directly where a port exists), IX (never synchronize the schema).
//
// Layout is NestJS resource style: each feature is a folder under src/ owning its
// controller, service, module, dto/ and entities/. Shared concerns live in
// config/, common/, contracts/, database/ and integrations/.
import eslint from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Constitution Principle 0 — backend/ must never reach into app/. */
const CROSS_PROJECT = {
  group: ['**/app/src/**', '../app/**', '**/../app/**'],
  message:
    'Constitution Principle 0: backend/ must not import from app/. The contract flows one way — backend zod schemas out via openapi.json (PRD §3.1).',
};

/**
 * Constitution Principle VIII — code that declares a dependency on an external
 * system depends on the port, never on the SDK. Adapters under integrations/ are
 * the only place these appear.
 */
const NO_SDK_INWARD = {
  group: [
    'openai',
    'openai/**',
    'cloudinary',
    'cloudinary/**',
    'nodemailer',
    'google-auth-library',
    'ioredis',
    'bullmq',
    'axios',
  ],
  message:
    'Constitution Principle VIII: depend on the port declared in <feature>/ports, never on a concrete SDK. Put the SDK call in an adapter under src/integrations/.',
};

export default tseslint.config(
  {
    ignores: [
      'eslint.config.mjs',
      'dist/**',
      'build/**',
      'coverage/**',
      'node_modules/**',
    ],
  },

  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  // Formatting is prettier's job alone — eslint-plugin-prettier was removed so
  // lint stays fast and reports rule violations, not whitespace.
  prettierConfig,

  {
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',

      // `_`-prefixed names are intentionally unused, and destructuring to omit
      // a key (`const { secret: _secret, ...rest } = x`) is a legitimate idiom.
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],

      'no-restricted-imports': ['error', { patterns: [CROSS_PROJECT] }],

      // Constitution Principle IX — synchronize MUST be false in every
      // environment, including local development.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "Property[key.name='synchronize'][value.value=true], Property[key.value='synchronize'][value.value=true]",
          message:
            'Constitution Principle IX: synchronize MUST be false in every environment. Schema changes ship as reviewed TypeORM migrations; synchronize:true eventually drops a column of real user data.',
        },
      ],
    },
  },

  // ------------------------------------------- Principle VIII: point inward
  // Ports declare what a feature needs from the outside world. They are
  // interfaces, so they may not import an SDK, and they may not import the
  // framework either — a port that depends on Nest is not swappable.
  {
    files: ['src/*/ports/**/*.ts', 'src/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [CROSS_PROJECT, NO_SDK_INWARD] },
      ],
    },
  },

  {
    files: ['src/*/ports/**/*.ts', 'src/shared/nutrition/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            CROSS_PROJECT,
            NO_SDK_INWARD,
            {
              group: ['express', 'express/**'],
              message:
                'Constitution Principle VIII: a port is a plain interface. Wire it up in a service or an integrations/ adapter.',
            },
          ],
        },
      ],
    },
  },

  // Element patterns match the element's FOLDER path, so they end in '/**' —
  // a trailing '/**/*' demands one more segment than the folder has and
  // silently matches nothing. `partialMatch: false` requires the whole folder
  // path to match, so 'src/*' cannot swallow 'src/*/ports'.
  // Narrow patterns must precede broad ones; first match wins.
  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      // boundaries resolves imports through the node resolver, which only
      // knows .js/.json. Without this every internal import is "unknown".
      'import/resolver': { node: { extensions: ['.ts', '.js', '.json'] } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'contracts', partialMatch: false, pattern: 'src/contracts/**' },
        { type: 'shared', partialMatch: false, pattern: 'src/shared/**' },
        { type: 'common', partialMatch: false, pattern: 'src/common/**' },
        { type: 'config', partialMatch: false, pattern: 'src/config/**' },

        {
          type: 'integrations',
          partialMatch: false,
          pattern: 'src/integrations/**',
        },
        { type: 'ports', partialMatch: false, pattern: 'src/*/ports/**' },
        // Narrower than 'database', so it must come first — otherwise every
        // entity is classified as database and the entity policy matches nothing.
        {
          type: 'entities',
          partialMatch: false,
          pattern: 'src/database/entities/**',
        },
        { type: 'database', partialMatch: false, pattern: 'src/database/**' },
        { type: 'dto', partialMatch: false, pattern: 'src/*/dto/**' },
        { type: 'scripts', partialMatch: false, pattern: 'src/scripts/**' },
        // Broadest: a feature folder (auth/, users/, health/, …).
        { type: 'feature', partialMatch: false, pattern: 'src/*' },
        { type: 'bootstrap', partialMatch: false, pattern: 'src' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          message:
            'Constitution Principle VIII: {{from.element.type}} may not import {{to.element.type}} — dependencies point inward.',
          policies: [
            {
              // A port is an interface declaration. It must not reach outward to
              // the concrete things that implement it, or the indirection buys
              // nothing.
              from: { element: { type: 'ports' } },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'integrations',
                        'database',
                        'feature',
                        'bootstrap',
                        'common',
                      ],
                    },
                  },
                },
              },
            },
            {
              // Entities are persistence models. They describe tables, not
              // behaviour, and must not pull in services or adapters.
              from: { element: { type: 'entities' } },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'integrations',
                        'feature',
                        'bootstrap',
                        'common',
                        'database',
                      ],
                    },
                  },
                },
              },
            },
            {
              // An adapter implements a port. It must not depend on the feature
              // that consumes it, or swapping providers stops being a config
              // change — the property 008-eval-harness relies on.
              from: { element: { type: 'integrations' } },
              disallow: {
                to: { element: { types: { anyOf: ['feature', 'bootstrap'] } } },
              },
            },
            {
              // Shared pure code and the contract schemas are leaves.
              from: { element: { types: { anyOf: ['shared', 'contracts'] } } },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'feature',
                        'integrations',
                        'database',
                        'common',
                        'bootstrap',
                      ],
                    },
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },

  // Tests may reach anywhere; boundaries are a production-code concern.
  {
    files: ['**/*.spec.ts', '**/*.e2e-spec.ts', 'test/**/*.ts'],
    rules: {
      'boundaries/dependencies': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
    },
  },
);
