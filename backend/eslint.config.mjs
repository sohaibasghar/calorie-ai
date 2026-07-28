// @ts-check
// Flat config. Enforces the constitution's server-side principles:
// 0 (no cross-project imports), VIII (dependencies point inward — no SDK in
// application or domain code), IX (never synchronize the schema).
//
// The modules/** rules below match no files until the module skeleton lands.
// They are written now so the first file in each layer is born inside the
// boundary rather than retrofitted into it.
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
 * Constitution Principle VIII — application services depend on ports, never on
 * a concrete SDK. Adapters under infrastructure/ are the only place these
 * appear.
 */
const NO_SDK_INWARD = {
  group: [
    'openai',
    'openai/**',
    'typeorm',
    'typeorm/**',
    '@nestjs/typeorm',
    'cloudinary',
    'cloudinary/**',
    'ioredis',
    'bullmq',
    'axios',
  ],
  message:
    'Constitution Principle VIII: this layer depends on a port declared in domain/ports, never on a concrete SDK. Put the SDK call in an adapter under infrastructure/.',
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

  // -------------------------------------------- Principle VIII: point inward
  {
    files: [
      'src/modules/*/application/**/*.ts',
      'src/modules/*/domain/**/*.ts',
      'src/shared/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [CROSS_PROJECT, NO_SDK_INWARD] },
      ],
    },
  },

  // Pure domain: no framework either. Ports are interfaces, not Nest providers.
  {
    files: ['src/modules/*/domain/**/*.ts', 'src/shared/nutrition/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            CROSS_PROJECT,
            NO_SDK_INWARD,
            {
              group: ['@nestjs/**', 'express', 'express/**'],
              message:
                'Constitution Principle VIII: the domain layer is framework-free. Wire it up in application/ or infrastructure/.',
            },
          ],
        },
      ],
    },
  },

  // Element patterns match the element's FOLDER path, so they end in '/**' —
  // a trailing '/**/*' demands one more segment than the folder has and
  // silently matches nothing. `partialMatch: false` requires the whole folder
  // path to match, so 'src/modules/*' cannot swallow 'src/modules/*/domain'.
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
        {
          type: 'contracts',
          partialMatch: false,
          pattern: 'src/contracts/**',
        },
        { type: 'shared', partialMatch: false, pattern: 'src/shared/**' },
        { type: 'common', partialMatch: false, pattern: 'src/common/**' },
        {
          type: 'infrastructure',
          partialMatch: false,
          pattern: 'src/infrastructure/**',
        },
        {
          type: 'module-domain',
          partialMatch: false,
          pattern: 'src/modules/*/domain/**',
        },
        {
          type: 'module-application',
          partialMatch: false,
          pattern: 'src/modules/*/application/**',
        },
        {
          type: 'module-infrastructure',
          partialMatch: false,
          pattern: 'src/modules/*/infrastructure/**',
        },
        {
          type: 'module-presentation',
          partialMatch: false,
          pattern: 'src/modules/*/presentation/**',
        },
        {
          type: 'module-root',
          partialMatch: false,
          pattern: 'src/modules/*',
        },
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
              // The domain layer is the centre. It imports nothing but itself,
              // shared pure code, and contracts.
              from: { element: { type: 'module-domain' } },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'module-application',
                        'module-infrastructure',
                        'module-presentation',
                        'infrastructure',
                        'common',
                        'bootstrap',
                      ],
                    },
                  },
                },
              },
            },
            {
              // Application depends on ports, not on their implementations.
              from: { element: { type: 'module-application' } },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'module-infrastructure',
                        'module-presentation',
                        'infrastructure',
                        'bootstrap',
                      ],
                    },
                  },
                },
              },
            },
            {
              // Shared and contracts are leaves: nothing module-specific.
              from: {
                element: { types: { anyOf: ['shared', 'contracts'] } },
              },
              disallow: {
                to: {
                  element: {
                    types: {
                      anyOf: [
                        'module-domain',
                        'module-application',
                        'module-infrastructure',
                        'module-presentation',
                        'infrastructure',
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
