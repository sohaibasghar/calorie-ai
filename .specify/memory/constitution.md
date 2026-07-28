# Calorie Tracker Constitution

Principles below are binding on all generated plans, tasks, and code. Where a
principle conflicts with convenience, the principle wins. Where a principle
conflicts with a feature spec, the spec must be amended, not the principle.

---

## Core Principles

### 0. `app/` and `backend/` Are Independent Projects

This repository contains two independently installed, built, tested, and
deployed projects: `app/` (React Native) and `backend/` (NestJS). There is no
workspace, no shared package, and no coupled build graph.

**One git repository at the root** tracks both projects plus `docs/` and
`.specify/`. Not submodules, not two repos. Independence is a build and import
boundary — never a version-control one.

Prohibited:

- Any `import` in `app/` that resolves into `backend/`, or the reverse.
- A workspace field, or a Turborepo/Nx config, that couples install or build
  across the two.
- A `tsconfig` `paths` entry resolving outside its own project root.
- A task in `tasks.md` that edits both projects as one unit of work. Tag tasks
  `[app]` or `[backend]`; a feature that needs both produces two PRs, backend
  first.

**One narrow exception: the root `package.json` holds husky and nothing else.**
Git hooks are a repository-level concern — `core.hooksPath` is a single setting
and two husky installations cannot both own it. That file MUST NOT gain a
`workspaces` field, a dependency used by either project, or a build, test, or
lint script. The `pre-commit` hook MUST remain a dispatcher that delegates to
each project's own `lint-staged`; it MUST NOT lint anything itself.

*Rationale:* the boundary is only real if it is mechanically impossible to
cross. One accidental deep import, or one root script that builds both sides,
and the two projects share a build graph again.

### I. Business Logic Is Independent of UI

Business logic MUST NOT live in screens or components.

The app has exactly four layers below the screen, and each import crossing a
boundary is a violation:

- **Screens** (`app/src/**/screens/**`) MUST import only: one feature hook,
  shared UI components, and types. Screens MUST NOT import axios, service
  modules, or TanStack Query hooks directly.
- **Feature hooks** (`app/src/features/*/hooks/**`) orchestrate: they compose
  query hooks and services and expose a flat interface to the screen.
- **Query hooks** (`app/src/features/*/api/**`) handle fetching, caching, and
  invalidation only. They MUST NOT contain business rules.
- **Services** (`app/src/features/*/services/**`, `app/src/domain/**`) are pure
  TypeScript. They MUST NOT import React, React Native, or any I/O library.

*Rationale:* a service with no React import tests in milliseconds with no
renderer or providers. Code that is expensive to test stops being tested, and
the nutrition math is the code that can least afford that.

This boundary is enforced by `boundaries/dependencies` and
`no-restricted-imports` in `app/eslint.config.mjs`, run on every commit by
`lint-staged` and in CI — not by review discipline. `boundaries/no-unknown-files`
is set to error, so a new directory under `src/` must declare which layer it
belongs to before its files will lint.

### II. Server State Lives in TanStack Query

All server state MUST be owned by TanStack Query. Fetching via `useEffect` +
`useState` is prohibited. Server data MUST NOT be duplicated into Zustand.

Zustand is permitted only for genuine client state: auth session, pending
analysis IDs, theme, transient UI flags.

*Rationale:* two caches for one truth diverge. The bug surfaces as stale
calorie totals, which destroys the product's credibility.

### III. The Model Never Computes Nutrition Values

Vision models MUST return only structured descriptive output: food labels,
preparation method, estimated volume and mass, confidence, and alternates.

Calorie and macronutrient values MUST be computed by deterministic arithmetic
from a canonical nutrition record: `grams × per_100g`. No code path may accept
a numeric nutrition value produced by a language model.

The vision response MUST be requested as schema-constrained structured output
**and** validated against the zod vision schema on receipt. A response that
fails validation is a failed inference run, never a partially-trusted result.

*Rationale:* generated numbers are unreproducible, ungroundable, and
untestable. Deterministic calculation means the same photo yields the same
result and the eval harness can measure real accuracy.

### IV. Estimates Are Presented as Estimates

The UI MUST NOT display a bare calorie figure implying precision that does not
exist. Every photo-derived estimate MUST carry a visible confidence state and a
one-tap correction path.

Accuracy claims in product copy, store listings, and marketing MUST NOT assert
exactness for photo-derived estimates.

*Rationale:* single-photo estimation cannot resolve hidden oils, depth, or
density. Expert human estimation lands ±20–25%. Claiming better is dishonest
and destroys trust on the first obvious miss.

### V. Health Safety Rails Are Non-Negotiable

Weight and diet planning features MUST enforce:

- No recommended intake below 1200 kcal/day (female) or 1500 kcal/day (male),
  and never below the user's calculated BMR.
- Deficit capped at 25% of TDEE; recommended loss capped at 1% of bodyweight
  per week.
- No plan generated for a target weight below BMI 18.5. Show the healthy range
  for the user's height instead.
- Planning features gated to 18+. Under-18 accounts get logging only.
- Pregnancy/breastfeeding flag disables deficit planning.
- Copy MUST NOT reward restriction, celebrate large deficits, or shame missed
  logs. Streaks reward *logging consistency*, never *low intake*.

**Enforced on both sides, independently.** The authoritative implementation is
`backend/src/modules/body-metrics/domain/`. The app MUST refuse to render an
unsafe target even if the API returns one, via its own implementation in
`app/src/domain/planning/`.

The two implementations are kept honest by a **test-vector fixture duplicated
byte-for-byte**:

- `backend/test/fixtures/safety-rails.vectors.json`
- `app/src/domain/planning/__fixtures__/safety-rails.vectors.json`

Each project MUST have a unit test asserting every vector. CI MUST diff the two
files and fail if they differ. A change that weakens any rule requires an
explicit constitution amendment, never a task-level decision.

*Rationale:* an app that hands someone an 800 kcal target causes real harm and
is a liability and app-store risk. With no shared package, a duplicated fixture
is the cheapest available substitute: the implementations are independent, the
expected behaviour is not.

### VI. The API Contract Is Defined Once, in the Backend

Every API request and response shape MUST be defined as a zod schema in
`backend/src/contracts/**` and consumed by NestJS via `nestjs-zod`. That is the
sole authority.

The app MUST NOT hand-write types for any shape the backend already defines.
Its types come from codegen:

1. `backend`: `npm run openapi:emit` → `backend/openapi.json`
2. the snapshot is copied to `app/openapi.json` and committed
3. `app`: `npm run api:types` → `app/src/lib/api/generated.ts`, committed

`generated.ts` MUST NOT be hand-edited. CI on `app/` MUST regenerate it and
fail on a non-empty diff.

*Rationale:* hand-written mirror types compile fine while being wrong.
Generated types cannot be wrong about the snapshot, and the snapshot's age is
visible in git history.

### VII. Duplication Is Budgeted, Not Ad Hoc

Exactly two pieces of logic exist in both projects, both listed here:

1. Portion re-computation for the confirmation UI (`app/src/domain/nutrition/`)
   — needed for 60fps slider feedback without a round trip.
2. M2 safety rail validators (Principle V).

Every other computed value — totals, macros, BMR, TDEE, deficit targets,
aggregations — is computed by the backend and sent to the app. The app MUST NOT
recompute a server-provided number in order to display it. Where the app's
optimistic portion math and the server disagree, **the server value wins**.

Adding a third duplication requires an amendment to this list.

### VIII. Dependencies Point Inward

Server-side, external systems MUST be reached through a port defined in the
domain layer and implemented by an adapter in `infrastructure/`. This applies
to the vision provider, nutrition data providers, and object storage.

Application services MUST depend on the port, never on a concrete SDK. No
`openai`, `cloudinary`, or `typeorm` import may appear in an application
service. The domain layer additionally imports no framework — no `@nestjs/*`,
no `express`. Both are enforced by `no-restricted-imports` and
`boundaries/dependencies` in `backend/eslint.config.mjs`.

*Rationale:* the eval harness must swap model id, prompt version, and provider
settings per request. With adapters that is configuration; without them it is a
rewrite.

### IX. Persistence Is TypeORM Migrations, Never Sync

`synchronize` MUST be `false` in every environment, including local
development. All schema changes ship as reviewed, generated migrations.
Migrations run as a deploy step, never on application boot. A literal
`synchronize: true` anywhere in `backend/src` is rejected by
`no-restricted-syntax`.

TypeORM `@Entity` classes are persistence models, not domain models. They live
in `modules/<x>/infrastructure/`. Application services depend on a repository
port declared in `modules/<x>/domain/ports/`.

Nutrition quantities MUST be stored as `numeric`, never `float`.

*Rationale:* `synchronize: true` eventually drops a column of real user data,
and float arithmetic makes totals irreproducible across queries.

### X. The Inference Pipeline Is Composed of Independently Testable Steps

Analysis MUST be structured as discrete steps — detect, resolve, calculate,
persist — each independently invocable with a context object.

*Rationale:* the eval harness needs to run detection alone against labelled
photos without a database. If the steps are tangled in one method, the eval
program never gets built and accuracy plateaus at v1.

### XI. Accuracy Is Measured, Not Asserted

A held-out eval set of scale-weighed meal photos MUST exist and MUST NOT appear
in any prompt. Every change to a prompt, model, or resolver MUST be scored
against it for food-ID accuracy, calorie MAPE, and portion MAPE. Regression
blocks the deploy.

Every prompt MUST be versioned, and the **exact pinned model id** recorded with
each inference run alongside raw request, response, latency, and cost. A model
id MUST NOT be resolved implicitly to "latest" — an unattributable
provider-side model change is an unattributable accuracy regression.

### XII. Local Dates, Not UTC Dates

Meal timestamps are stored in UTC, and the user's local date MUST be
denormalised onto the record at write time. All daily, weekly, biweekly, and
monthly aggregation MUST bucket by that stored local date.

*Rationale:* computing date buckets from UTC at query time silently corrupts
daily totals for every user not on UTC.

### XIII. Secrets and Signing Stay Server-Side

Provider API keys, upload signing secrets, and LLM credentials MUST NOT ship in
the app bundle. Direct-to-storage uploads MUST use a server-signed signature.
The API MUST accept a storage object ID scoped to the authenticated user, never
a client-supplied URL, and MUST NOT forward a client-supplied URL to the vision
provider.

Environment configuration MUST follow this shape in both projects:

- Every variable MUST be declared in one place — `backend/src/config/env.schema.ts`
  (zod) and `app/src/config/` (`ENV_KEYS` + `dotenv.d.ts`) — and validated
  before use. The backend validates inside `ConfigModule.forRoot({ validate })`
  so an invalid value crashes at boot; the app validates at module load so it
  fails on launch. Validation MUST report every problem at once.
- `.env` MUST NOT be committed. `.env.example` MUST be committed, MUST list
  every declared key, and MUST itself satisfy validation.
- Backend code MUST read `ConfigService`, never `process.env` directly, so the
  exposed surface stays a validated whitelist.
- `app/.env*` MUST contain only values safe to read out of a decompiled bundle.
  A key or value matching `SECRET`, `PRIVATE_KEY` or `sk-…` is a violation and
  is rejected by `app`'s `check:env`.
- No environment variable may weaken a principle. There is deliberately no
  `DATABASE_SYNCHRONIZE` (Principle IX), and `OPENAI_VISION_MODEL` is a
  required pinned id, never "latest" (Principle XI).

*Rationale:* unsigned upload presets get drained from a decompiled bundle, and
fetching a client-supplied URL server-side is an SSRF vector. Unvalidated env is
the same class of failure deferred: the value is missing either way, but without
validation it surfaces as `undefined` in the middle of a request instead of as a
refusal to start.

### XIV. Reads Are Cache-First; Writes Require Network and Fail Loudly

Offline write queuing is **out of scope**. The rules that replace it:

- The TanStack Query **query** cache MUST be persisted to MMKV so a cold start
  renders from cache before the network resolves.
- The **mutation** cache MUST NOT be persisted. No resumable write queue, no
  replay-on-reconnect.
- A write attempted without connectivity MUST fail with an explicit, retryable
  error surfaced to the user. Silent drops are prohibited, and an optimistic
  row MUST NOT survive a failed write.
- Connectivity state MUST be visible in the UI (offline banner) whenever a
  write path is reachable.

*Rationale:* a half-built offline queue is worse than none — it replays writes
days late and produces duplicate meals. If this is revisited, it is a full
feature with conflict rules, not an incremental change.

### XV. Long-Running Work Survives Navigation

Analysis takes 4–8 seconds and users will navigate away or background the app.
Pending analysis state MUST be persisted to MMKV and owned above the root
navigator, never in screen-scoped state.

Delivery MUST NOT rely solely on websocket or push. Reconciliation on app
resume against pending records is the mechanism of record. Every pending state
MUST have a timeout to a recoverable, retryable state — never an indefinite
spinner.

### XVI. Design Tokens Only

Colors, spacing, radii, and typography MUST come from the design token set. Raw
hex values and ad-hoc numeric spacing in component code are prohibited.

### XVII. Ship Trustworthy Before Ship Clever

Exact-value logging — **manual entry and kitchen-scale gram entry against the
food catalog** — MUST be implemented and shipped before photo analysis, and
MUST remain available afterwards.

Barcode scanning is deferred, not cancelled. Its removal narrows this
principle's margin: manual gram entry is exact only when the user weighs the
food. Nothing in the photo path may be justified by "the exact path is good
enough."

*Rationale:* it delivers a product users can trust before AI risk enters the
system, and it means the photo path degrades to a usable app rather than to
nothing when inference fails.

### XVIII. No Expo in `app/`

`app/` is a bare React Native CLI project with committed `android/` and `ios/`
directories. No `expo` or `expo-*` package may be added to
`app/package.json`. Native module setup is done directly via CocoaPods and
Gradle.

*Rationale:* Expo config plugins and `prebuild` fight committed native
projects. Pick one model; this project picked direct native control.

---

## Testing Requirements

`app/` runs jest with two projects: a `node`-env project for `src/domain` and
services, and a `react-native`-preset project for components.

- `app/src/domain/**` — portion arithmetic and safety rails: unit tested, no
  exceptions. Highest-consequence, cheapest-to-test code in the app.
- `backend/src/shared/nutrition/**` and
  `backend/src/modules/body-metrics/domain/**`: unit tested, no exceptions.
- Safety-rail vectors: every vector in the duplicated fixture asserted on both
  sides (Principle V), plus a CI diff of the two fixture files.
- Services: unit tested with no renderer.
- Feature hooks: tested with a mocked query client.
- Pipeline steps: tested in isolation with fixture inputs.
- Repository ports: application services tested against in-memory fakes, not a
  live database.
- One integration test per shipped feature covering the primary happy path.
- Components that only lay out need no test. Any component with a conditional
  does.

---

## Tooling

Each project owns its own toolchain; the versions and configs are per project,
not shared. Both run ESLint 9 flat config, Prettier 3, and lint-staged, with
identical `.prettierrc`.

- **Prettier is the only formatter.** `eslint-config-prettier` is last in both
  configs. `eslint-plugin-prettier` MUST NOT be used — lint reports rule
  violations, not whitespace.
- `lint` and `format:check` MUST NOT write. `lint:fix` and `format` may.
  CI and `npm run verify` use the non-writing pair.
- `npm run verify` in each project is typecheck + lint + format:check + test,
  and is the gate before pushing.
- `--max-warnings 0`: a warning is a failure. Do not downgrade a rule to
  silence it.
- The pre-commit hook is a dispatcher only (see Principle 0).

## Development Workflow

- **Implementation MUST consult the installed stack skills before writing code
  in that area**, not after. `backend/` work reads `nestjs-best-practices`;
  `app/` work reads `react-native-design` and `vercel-react-native-skills`; UI
  design work reads `frontend-design`. They are symlinked from `.agents/skills/`
  into `.claude/skills/` so they load as project skills.
- **Skills are advice; this constitution is binding.** Where a skill conflicts
  with a principle here, the principle wins, and the conflict MUST be recorded
  in CLAUDE.md rather than silently resolved. Two conflicts are known and
  already recorded: `vercel-react-native-skills` targets Expo and prescribes
  `expo-image` and monorepo layouts, both forbidden by Principles XVIII and 0;
  and `nestjs-best-practices` forbids `synchronize: true` only in production,
  where Principle IX forbids it in every environment.
- `/clarify` MUST be run before `/plan` on every feature. Underspecified
  behaviour — empty detection results, timezone edges, correction semantics —
  gets caught here or becomes a bug.
- `/analyze` MUST be run before `/implement` on any feature touching
  `backend/src/contracts`, `app/src/lib/api/generated.ts`, or the duplicated
  domain code, to catch contract drift across spec, schema, snapshot, and
  generated types.
- `spec.md` describes behaviour only. Technology names belong in `plan.md`. A
  spec that names a library has failed review.
- `plan.md` states stack per project, `app/` and `backend/` separately.
- `tasks.md` tags every task `[app]` or `[backend]`, and orders backend before
  the app tasks that depend on its endpoints.
- Milestone boundaries are hard. M0 contains no food, meal, camera, or
  nutrition code, and no camera library install.

---

## Governance

This constitution supersedes ad-hoc practice. Amendments require an explicit
edit to this file with a version bump and a note of what changed and why.

Principles III, V, and XI are the load-bearing ones: they protect correctness,
user safety, and the ability to improve. Weakening them requires a deliberate
amendment and MUST NOT happen as a side effect of a task-level decision.

Compliance is verified by `/analyze` per feature, by `lint-staged` on every
commit, and by CI: `boundaries/dependencies` plus `no-restricted-imports` for
Principles 0, I and VIII, `no-restricted-syntax` for IX, generated-types diff
for VI, fixture diff and unit tests for V, `check:env` plus the `.env.example`
specs for XIII, eval gate for XI.

### Amendment log

**2.3.0 — 2026-07-28.** Added to Development Workflow: implementation must
consult the installed stack skills for the area being worked on, and skills are
subordinate to this constitution with known conflicts recorded in CLAUDE.md
rather than resolved silently. No principle changed.

**2.2.0 — 2026-07-28.** Extended Principle XIII with the environment
configuration contract: single declaration point per project, validated before
use with all problems reported at once, `.env` never committed, `.env.example`
committed and self-valid, `ConfigService` over `process.env`, no secrets in app
env, and no variable that can weaken another principle. Added `check:env` to the
enforcement list.

**2.1.0 — 2026-07-28.** Amended Principle 0 to permit a root `package.json`
containing husky and nothing else, since `core.hooksPath` is a single
repository-level setting; the pre-commit hook is constrained to being a
dispatcher. Named the concrete lint rules enforcing Principles I, VIII and IX
in each principle. Added a Tooling section: Prettier is the sole formatter,
`eslint-plugin-prettier` prohibited, non-writing `lint`/`format:check` for CI,
`--max-warnings 0`.

**2.0.0 — 2026-07-28.** Restructured for two independent projects. Added
Principle 0 (project independence), VII (budgeted duplication), IX (TypeORM
migrations, never sync), XVIII (no Expo). Rewrote VI: the shared
`packages/core` contract package is replaced by backend-owned zod schemas plus
OpenAPI codegen into the app. Rewrote V: safety rails now enforced by two
independent implementations bound by a duplicated test-vector fixture.
Replaced the offline-sync principle with XIV (cache-first reads, loud write
failures) — offline write queuing is descoped. Amended XVII: exact-value
logging is now manual + kitchen-scale entry, barcode deferred. Vision provider
narrowed to OpenAI; III and XI gained structured-output validation and pinned
model-id requirements. Mobile paths updated from Expo Router to React
Navigation.

**Version:** 2.3.0 | **Ratified:** 2026-07-28 | **Last Amended:** 2026-07-28
