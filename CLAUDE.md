<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
`specs/001-foundation/plan.md`, with `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md` beside it.
<!-- SPECKIT END -->

# CalorieAI

AI photo calorie tracker. Full requirements: `docs/calorie-tracker-prd-v2.md`.
Binding rules: `.specify/memory/constitution.md` — read it before planning or
implementing. The constitution wins over convenience.

## Two independent projects

```
app/       React Native 0.86, bare CLI (NO Expo). Own package.json/node_modules.
backend/   NestJS 11 + PostgreSQL/TypeORM.        Own package.json/node_modules.
docs/      PRD
.specify/  constitution, templates, specs
.husky/    git hooks — dispatcher only, see below
package.json  root: husky ONLY. Not a workspace. Add nothing else here.
```

No monorepo, no workspace, no `packages/`, no shared code. `app/` never imports
from `backend/` and vice versa. No root `package.json`.

**One git repo at the root** covering `app/`, `backend/`, `docs/`, `.specify/`.
Not submodules, not two repos — independence is a build/import boundary, not a
version-control one. Ignores are layered: each project's `.gitignore` owns its
own artifacts; the root one carries cross-project noise and `.env` rules.

## Commands

Always run from inside the project directory — there is no root task runner.

```bash
# once, at the repo root — installs husky and sets core.hooksPath
npm install

# env — required before either project runs
cd app     && cp .env.example .env
cd backend && cp .env.example .env

# app
cd app && npm install && (cd ios && pod install)
npm run ios | npm run android | npm start
npm run verify           # typecheck + lint + format:check + check:env + test
npm run lint | npm run lint:fix | npm run format | npm test
npm run check:env        # .env.example vs src/config drift
npm run api:types        # openapi.json → src/lib/api/generated.ts (never hand-edit)
ENVFILE=.env.staging npm run android    # per-environment build

# backend
cd backend && npm install
npm run start:dev
npm run verify           # typecheck + lint + format:check + test
npm run lint | npm run lint:fix | npm run format | npm test | npm run test:e2e
npm run openapi:emit     # → backend/openapi.json
npm run typeorm -- migration:generate|migration:run
```

`lint` and `format:check` never write. `lint:fix` and `format` do. CI and
`verify` use the non-writing pair.

## Lint, format, hooks

Each project owns its own toolchain — eslint 9 flat config, prettier 3, and
lint-staged in `app/` and in `backend/`, with identical `.prettierrc`. Prettier
is the only formatter; eslint reports rule violations, never whitespace
(`eslint-config-prettier` last in both configs, `eslint-plugin-prettier`
deliberately not used).

`lint-staged` passes `--no-warn-ignored` to eslint. Without it, staging a
committed-but-eslint-ignored file — `app/src/lib/api/generated.ts` is one —
produces a *"File ignored because of a matching ignore pattern"* **warning**,
which `--max-warnings 0` turns into a failed commit. Project-wide `npm run lint`
never hits this, because it does not name the file explicitly.

`.husky/pre-commit` is a dispatcher and nothing else: it checks which project
has staged files and runs that project's `lint-staged` with that project's cwd.
It never lints anything itself. Husky has to live at the git root; the linting
does not.

The eslint configs are where the constitution is mechanically enforced, so a
violation is a red build rather than a review comment:

| Rule | Enforces |
|---|---|
| `boundaries/dependencies` | Principle I four layers (`app`), Principle VIII inward deps (`backend`) |
| `boundaries/no-unknown-files` | every new `src/` directory must declare its layer |
| `no-restricted-imports` | no cross-project imports, no Expo, no SDK in application/domain, no axios or query hooks in screens |
| `no-restricted-syntax` | `synchronize: true` is rejected (Principle IX) |

Two things about `boundaries` that are easy to break silently:

- Element `pattern`s match the element's **folder** path, so they end in `/**`.
  A trailing `/**/*` needs one more segment than the folder has, matches
  nothing, and the file falls through to a broader element.
- `settings['import/resolver'].node.extensions` must list `.ts`/`.tsx`, or
  every internal import is reported as an unknown dependency.

## Environment

Both projects: `.env` is gitignored, `.env.example` is committed and is the
source of truth for *which keys exist*. Neither project starts without one.

**backend** — `src/config/env.schema.ts` is a zod schema; `validateEnv` runs
inside `ConfigModule.forRoot({ validate })`, so a missing or malformed value
crashes at boot with every problem listed at once. Read values through
`ConfigService<Env, true>` with `config.get('KEY', { infer: true })`, never
`process.env` directly — `ConfigService` exposes only the parsed, coerced,
defaulted whitelist. `.env` is ignored entirely when `NODE_ENV=production`;
those values come from the deployment environment.

**app** — `react-native-dotenv` (babel, no native changes) exposes a virtual
`@env` module, typed by `src/config/dotenv.d.ts`. `src/config/env.ts` is the
only file that imports `@env`; everything else imports `env` from it.
`readEnv` in `src/config/env.validation.ts` is pure and unit-tested.
Select a file per build with `ENVFILE=.env.staging`.

Rules:

- Values are **inlined at bundle time**. After editing `.env`, restart Metro
  with `--reset-cache` or the old values keep being served.
- Adding a key to the app means editing three files together — `.env.example`,
  `dotenv.d.ts`, and `ENV_KEYS` in `env.validation.ts`. `npm run check:env`
  fails the build if they disagree, and also rejects any key or value that
  looks like a secret.
- The declaration file is named `dotenv.d.ts`, **not** `env.d.ts`: a `foo.d.ts`
  next to a `foo.ts` is treated by TypeScript as that file's redundant
  declaration and dropped from the program, so `@env` would not resolve.
- No `@types/node` in `app/` — node's globals would override RN's, most visibly
  turning `setTimeout` into `NodeJS.Timeout`. That is why the env drift check is
  a `scripts/*.mjs` node script rather than a jest test.
- Constitution XIII: app env holds only values safe to read out of a decompiled
  bundle. There is deliberately no `DATABASE_SYNCHRONIZE` key anywhere
  (Principle IX).
- CI and `npm run test:e2e` need a `.env` present — the e2e suite boots
  `AppModule`, which validates env.

`app/eslint.config.mjs` strips `eslint-plugin-ft-flow` out of
`@react-native/eslint-config`. That config claims eslint 9 support but the
bundled Flow plugin still calls the removed `context.getAllComments()`, which
crashes the run on any `.js` file. Revisit when upstream bumps it.

## Stack

**app/** — React Navigation v7 (native-stack + bottom-tabs + drawer) · TanStack
Query v5, MMKV-persisted queries · Zustand (client state only) · Axios ·
NativeWind v4 + react-native-reusables · lucide-react-native on
react-native-svg (icons) · FlashList · react-native-fast-image ·
react-native-keychain · react-native-vision-camera (arrives with the photo
feature, not before) · reanimated · jest (two projects: node env for
`src/domain`, RN preset for components)

**backend/** — NestJS 11 modular monolith · PostgreSQL + TypeORM
(`synchronize: false`, always) · zod + nestjs-zod · Redis/BullMQ · Cloudinary ·
OpenAI vision · ports/adapters for every external system

## iOS native traps (bare RN 0.86)

**Never `rm -rf app/ios/build`.** RN 0.86 writes codegen output into
`ios/build/generated/ios/ReactCodegen/`, and the Pods project references those
files as build inputs. Deleting the directory produces a wall of
`Build input file cannot be found: .../ReactCodegen/rnworklets-generated.mm`
and `xcodebuild exited with error code '65'`, which reads like a broken
dependency and is really a deleted generated file.

- To clear a **build** cache: delete `~/Library/Developer/Xcode/DerivedData/CalorieAI-*`.
- To restore **codegen**: `cd app/ios && pod install` regenerates it.

**Two packages must be direct dependencies, not transitive.** CocoaPods only
autolinks direct dependencies, so a peer that npm installed transitively resolves
fine in JS and then fails at `pod install`:

- `react-native-mmkv@4` is built on Nitro and needs `react-native-nitro-modules`
  — without it: `Unable to find a specification for NitroModules`.
- `react-native-reanimated@4` split worklets out and needs
  `react-native-worklets` (its `/plugin` is now just a re-export of
  `react-native-worklets/plugin`).

**A stale simulator keychain survives app reinstalls.** The iOS Simulator's
keychain is per-device, not per-install, so a session written by an earlier build
persists and the app launches straight into the signed-in shell — which reads as a
broken auth guard. `xcrun simctl keychain <udid> reset` before concluding the
three-state guard is wrong.

**After adding any native module**: `pod install`, then a native rebuild.
`npm start` alone leaves you on the old binary, which surfaces as
`Invariant Violation: TurboModuleRegistry.getEnforcing('X') could not be found`.

**`initialRouteName` and fast refresh.** Fast refresh preserves navigation state,
so changing a navigator's `initialRouteName` appears to do nothing. Remount with
`xcrun simctl terminate <udid> <bundle-id> && xcrun simctl launch …`.

**The dev LogBox covers the screen you are auditing.** Anything that reaches
`console.error` — including `ErrorBoundary.componentDidCatch` — raises a full-screen
overlay. This is why the recovery screen is a separately exported `ErrorFallback`:
it can be rendered without throwing.

## Backend traps

**`NestFactory.create` terminates the process itself on a module-graph error**, and
`{ logger: false }` suppresses the message — so the script exits 1 with *no output
at all*, which reads as "it silently did nothing". Any script that creates an app
without listening (`scripts/emit-openapi.ts`) must pass `abortOnError: false` so the
failure arrives as a rejection you can print.

**A module may only export what it imports or provides.** Re-exporting `JwtModule`
from a module that gets it via another module is rejected at boot with
`Nest cannot export a provider/module that is not a part of the currently processed
module`. Export the intermediate module instead.

**`nest start` runs a compiled `dist/`.** A dev server left running from an earlier
session serves stale code, so a new route 404s against what looks like a live
backend. Check `ps -o command= -p $(lsof -ti tcp:3000)` before debugging a missing
endpoint.

## Skills to consult when implementing

Four skills are installed in `.agents/skills/` and symlinked into `.claude/skills/`
so they load as project skills. **Read the relevant one before writing code in
that area** — not after.

| Area | Skill | Read for |
|---|---|---|
| `backend/` | `nestjs-best-practices` | 40 rules: module architecture, DI, error handling, security, TypeORM migrations, N+1, transactions, health checks |
| `app/` | `react-native-design` | React Navigation patterns, Reanimated 3 worklets, styling, 60fps animation |
| `app/` | `vercel-react-native-skills` | List performance, GPU-only animation, native navigators, Pressable, safe areas, React Compiler — **with the overrides below** |
| `app/` UI | `frontend-design` | Visual direction, typography, avoiding templated defaults |

### Overrides — where a skill contradicts this project

`vercel-react-native-skills` targets **Expo**. Its stack-neutral rules are good;
these specific ones do not apply here:

- `ui-expo-image` says use `expo-image` for all images. **Ignore** — constitution
  XVIII forbids Expo. Use `react-native-fast-image` (PRD §4).
- Any `expo-router`, `expo-*`, or config-plugin prescription. **Ignore** — we use
  React Navigation v7 on bare RN with committed `android/`/`ios/`.
- `monorepo-*` rules. **Not applicable** — constitution 0, no workspace.
- `ui-styling` (StyleSheet or NativeWind) is consistent with our NativeWind choice.

`nestjs-best-practices` says never use `synchronize: true` **in production**.
This project is stricter: constitution IX forbids it in **every** environment,
including local development. The stricter rule wins.

`nestjs-best-practices` → `security-validate-all-input` prescribes
**class-validator**. Constitution VI mandates zod via `nestjs-zod`, because the
same schemas must generate the OpenAPI document the app's types come from —
class-validator cannot do that. **Use nestjs-zod.**

`react-native-design` examples use **raw hex colours** (`#1f2937`, `#6b7280`).
Constitution XVI allows design tokens only. Copy the patterns, not the literals.

`react-native-design` recommends **`expo-font`** for custom fonts. Constitution
XVIII forbids Expo. Use `react-native-asset`.

`react-native-design` says "use FlatList for lists"; `vercel-react-native-skills`
says FlashList for large lists. PRD §4 chooses **FlashList**.

**⚠ TypeORM is at 1.x, not 0.3.x.** Every tutorial, answer, and remembered
example — including this skill's own snippets — describes 0.3.x. Read the
installed typings in `backend/node_modules/typeorm` before writing DataSource,
entity, or migration code. See `specs/001-foundation/research.md` §1.

Where any skill conflicts with `.specify/memory/constitution.md`, the
constitution wins. Skills are advice; the constitution is binding.

## Rules that get violated most

- **Screens import exactly one feature hook** plus UI components and types.
  Four layers: screen → feature hook → query hook → service. Services in
  `app/src/features/*/services/` and `app/src/domain/` import no React.
- **The model never produces a nutrition number.** Vision returns structured
  descriptive JSON; calories come from `grams × per_100g` in backend code.
- **API types are generated**, not written. Backend zod → `openapi.json` →
  `app/src/lib/api/generated.ts`. Contract change = backend PR first, app PR
  second.
- **Only two duplications exist** between the projects: portion arithmetic and
  M2 safety-rail validators. Everything else computed is computed server-side
  and sent down. A third duplication needs a constitution amendment.
- **Safety rails** (calorie floors, 25% deficit cap, BMI 18.5 refusal, 18+
  gate) are enforced in both projects, bound by a fixture duplicated
  byte-for-byte in `backend/test/fixtures/` and
  `app/src/domain/planning/__fixtures__/`.
- **No `expo-*` package in `app/package.json`.** Bare RN with committed
  `android/`/`ios/`; native setup via CocoaPods and Gradle.
- **Out of scope, do not build:** barcode scanning, offline write sync. Reads
  are cache-first; writes need network and must fail with a visible retryable
  error.
- **Aggregate by the stored local date** on the meal record, never by bucketing
  UTC at query time.

## Spec-kit

`spec.md` = behaviour, no library names. `plan.md` = stack, stated per project.
`tasks.md` = every task tagged `[app]` or `[backend]`, backend ordered first.
`/clarify` before `/plan`; `/analyze` before `/implement` on anything touching
contracts or generated types.

Feature order: `001-foundation` · `002-food-catalog` · `003-daily-log` ·
`004-photo-upload` · `005-analysis-pipeline` · `006-meal-confirmation` ·
`007-stats-dashboard` · `008-eval-harness` · `009-body-metrics` ·
`010-weight-planning`.
