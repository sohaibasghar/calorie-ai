# Implementation Plan: Foundation — Account Access and App Shell

**Branch**: `001-foundation` | **Date**: 2026-07-28 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-foundation/spec.md`

## Summary

Deliver accounts, sessions, the navigation shell, and honest failure behaviour across two independent projects. No food, meal, camera, or nutrition capability.

Backend supplies registration and sign-in by password or Google, rotating sessions, password reset, rate limiting, a stable error shape, a health endpoint, and the emitted OpenAPI document. App supplies the three-state auth switch, drawer-with-tabs shell, an Axios client whose refresh is serialised by a mutex, cache-first reads persisted to MMKV, keychain-held session material, a two-layer design token system with light and dark appearances and a persisted per-device preference, the base component set built on those tokens, and the profile screen as the worked example of all four layers.

Sequencing is backend first: it lands endpoints and emits `openapi.json`; the app then pulls that snapshot in, regenerates types, and builds the UI against them.

## Technical Context

**Language/Version**: TypeScript 5.7+ on both sides. Node ≥22.11 (`backend`), React Native 0.86.2 / React 19.2.3 (`app`).

**Primary Dependencies**

*backend*: NestJS 11 · TypeORM **1.1.0** + `@nestjs/typeorm` 11 · `pg` 8 · `nestjs-zod` 5 + zod 4 · `@nestjs/swagger` 11 · `@nestjs/jwt` 11 · `argon2` 0.45 (argon2id) · `google-auth-library` 10 · `@nestjs/throttler` 6 · `nodemailer` 9 · `@nestjs/config` 4 (already installed)

*app*: React Navigation 7 (`native-stack` 7.18, `bottom-tabs` 7.18, `drawer` 7.13) · `react-native-screens` 4.26 · `react-native-gesture-handler` 3.1 · `react-native-reanimated` 4.5 · `react-native-safe-area-context` 5.8 · TanStack Query 5.101 + `react-query-persist-client` · `react-native-mmkv` 4.3 · `react-native-keychain` 10 · `@react-native-google-signin/google-signin` 16.1 · Axios 1.18 · Zustand 5 · NativeWind 4.2 + **tailwindcss 3.4.19 (not 4.x — see research)** · `openapi-typescript` 7.13 (dev) · `@testing-library/react-native` 14

**Storage**: PostgreSQL (backend, via TypeORM migrations only). MMKV for the app's persisted query cache; OS keychain/keystore for session material. No SQLite, no client write queue.

**Testing**: `backend` jest + Supertest (unit + e2e). `app` jest with two projects — `node` env for `src/domain` and services, `react-native` preset for components — plus `@testing-library/react-native`.

**Target Platform**: iOS 15.1+ and Android 7+ (React Native 0.86 floors), bare CLI with committed `android/`/`ios/`. Backend: Node 22 server.

**Project Type**: Mobile app plus API, as two independently built and deployed projects in one repository.

**Performance Goals**: Cold start renders cached content before any network response (SC-006). Connectivity loss visible within 2s (SC-004). Sign-up to shell under 2 minutes (SC-001). Session renewal collapses N concurrent 401s into exactly one refresh (FR-012).

**Constraints**: No Expo packages anywhere in `app` (Principle XVIII). No cross-project imports (Principle 0). `synchronize: false` in every environment (Principle IX). No secrets in the app bundle (Principle XIII). Query cache persisted, mutation cache **not** (Principle XIV). Design tokens only, no raw hex (Principle XVI).

**Scale/Scope**: Single-digit users during M0. 3 tables, ~9 endpoints, ~10 screens including placeholders.

## Constitution Check

*GATE: evaluated before Phase 0 and re-evaluated after Phase 1.*

| Principle | Applies | Verdict | How this plan satisfies it |
|---|---|---|---|
| 0 — Independent projects | Yes | **PASS** | Two dependency sets, no shared code, no root build script. Tasks tagged `[app]`/`[backend]`, backend ordered first. Contract crosses by `openapi.json` snapshot only. |
| I — Business logic out of UI | Yes | **PASS** | Profile slice implemented through screen → feature hook → query hook → service. `boundaries/dependencies` already configured and verified; `no-unknown-files` forces each new `src/` directory to declare its layer. |
| II — Server state in TanStack Query | Yes | **PASS** | `useMe`/`useUpdateMe` own server state. Zustand holds only auth status and tokens — explicitly permitted client state. No server data duplicated into the store. |
| III — Model never computes nutrition | No | N/A | No inference in this feature. |
| IV — Estimates presented as estimates | No | N/A | No estimates in this feature. |
| V — Safety rails | No | N/A | No planning features. Spec collects no date of birth. |
| VI — Contract defined once | Yes | **IN SCOPE** | zod schemas in `backend/src/contracts`, `nestjs-zod` for validation and Swagger, `openapi:emit` script, snapshot committed to `app/openapi.json`, `api:types` generating committed `generated.ts`, CI diff gate. |
| VII — Budgeted duplication | Yes | **PASS** | This feature introduces neither of the two permitted duplications. No third one appears. |
| VIII — Dependencies point inward | Yes | **IN SCOPE** | `GoogleIdentityPort` and `MailerPort` declared in `modules/auth/domain/ports`, adapters (`google-auth-library`, `nodemailer`) in `infrastructure/`. Repository ports per module. No SDK import in any application service. |
| IX — TypeORM migrations, never sync | Yes | **IN SCOPE** | Standalone `DataSource` for the CLI, `synchronize: false` everywhere, first migration creating all three tables, migrations run as a deploy step. `no-restricted-syntax` already rejects `synchronize: true`. |
| X — Pipeline steps | No | N/A | No inference pipeline. |
| XI — Accuracy measured | No | N/A | No inference. |
| XII — Local dates not UTC | Partial | **PASS** | No meal timestamps yet. `createdAt` values are UTC instants with no date bucketing, so the principle is not yet engaged; the denormalised local-date column arrives with `003-daily-log`. |
| XIII — Secrets server-side | Yes | **PASS** | Env validation already shipped. Google **web** client id is public by design; the id token is verified server-side. No provider secret in the bundle. |
| XIV — Cache-first reads, loud writes | Yes | **IN SCOPE** | `PersistQueryClientProvider` over an MMKV persister, **queries only**. Mutation cache deliberately not persisted. Offline write attempts fail visibly and retryably. |
| XV — Long work survives navigation | No | N/A | No long-running work in this feature. |
| XVI — Design tokens only | Yes | **IN SCOPE** | Two-layer token set in `app/src/theme`: a raw palette, and semantic roles that resolve per appearance. Components consume **only** semantic roles, never the palette and never a conditional on the current appearance. No raw hex in component code — note this contradicts the `react-native-design` skill's examples (see below). |
| XVII — Trustworthy before clever | No | N/A | No logging paths in this feature. |
| XVIII — No Expo | Yes | **PASS** | Google sign-in via `@react-native-google-signin/google-signin` (bare-RN native module). Fonts via `react-native-asset`. Images via `react-native-fast-image` when needed. `no-restricted-imports` already bans `expo*` specifiers. |

**Gate result: PASS.** No violations requiring justification. Nothing to record in Complexity Tracking.

### Skill conflicts found while consulting the skills

Constitution 2.3.0 requires implementation to consult the stack skills and to record conflicts rather than resolve them silently. Three new conflicts surfaced during this plan, in addition to the two already in CLAUDE.md:

1. **`nestjs-best-practices` → `security-validate-all-input` prescribes `class-validator`.** Principle VI mandates zod via `nestjs-zod`, because the same schemas must produce the OpenAPI document the app's types are generated from. class-validator cannot do that. **Constitution wins; use nestjs-zod.**
2. **`react-native-design` examples use raw hex colours** (`#1f2937`, `#6b7280`). Principle XVI forbids raw hex in component code. **Constitution wins; the same patterns with token references.**
3. **`react-native-design` "Common Issues" recommends `expo-font` for custom fonts.** Principle XVIII forbids Expo. **Use `react-native-asset`.**

Also noted, not a conflict: `react-native-design` says "Use FlatList for lists" while `vercel-react-native-skills` says FlashList for large lists. PRD §4 chooses FlashList; no long lists exist in this feature, so the question is deferred to `003-daily-log`.

## Project Structure

### Documentation (this feature)

```text
specs/001-foundation/
├── plan.md              # This file
├── research.md          # Phase 0 — decisions, rationale, alternatives
├── data-model.md        # Phase 1 — entities, TypeORM mapping, first migration
├── quickstart.md        # Phase 1 — how to run and verify the feature
├── contracts/
│   ├── README.md        # Contract rules, error shape, status codes
│   └── endpoints.md     # The nine endpoints with request/response shapes
├── checklists/
│   └── requirements.md  # Spec quality checklist (from /speckit.specify)
└── tasks.md             # Phase 2 — created by /speckit.tasks, not here
```

### Source Code (repository root)

```text
backend/src/
├── main.ts                          # exists — add global filter, Swagger, throttler
├── app.module.ts                    # exists — wire the modules below
├── config/                          # exists — env schema and validation
├── contracts/                       # NEW — zod schemas: the API contract authority
│   ├── auth.contract.ts
│   ├── user.contract.ts
│   └── error.contract.ts
├── common/                          # NEW
│   ├── filters/all-exceptions.filter.ts
│   ├── guards/jwt-auth.guard.ts
│   ├── interceptors/request-logging.interceptor.ts
│   └── errors/domain-error.ts        # domain error base + stable codes
├── infrastructure/                  # NEW
│   ├── database/
│   │   ├── data-source.ts           # standalone, for the TypeORM CLI
│   │   ├── database.module.ts
│   │   └── migrations/
│   ├── identity/google-identity.adapter.ts
│   └── mail/nodemailer-mailer.adapter.ts
└── modules/                         # NEW
    ├── health/                      # GET /health
    ├── users/
    │   ├── domain/{user.ts,ports/user.repository.port.ts}
    │   ├── application/users.service.ts
    │   ├── infrastructure/{user.entity.ts,typeorm-user.repository.ts}
    │   └── presentation/users.controller.ts
    └── auth/
        ├── domain/
        │   ├── {identity.ts,session.ts,password-reset.ts}
        │   └── ports/{identity.repository.port.ts,session.repository.port.ts,
        │              password-reset.repository.port.ts,
        │              google-identity.port.ts,mailer.port.ts,password-hasher.port.ts}
        ├── application/{auth.service.ts,session.service.ts,password-reset.service.ts}
        ├── infrastructure/{identity.entity.ts,session.entity.ts,
        │                  password-reset.entity.ts,typeorm-*.repository.ts,
        │                  argon2-password-hasher.ts}
        └── presentation/auth.controller.ts

app/
├── openapi.json                     # NEW — committed snapshot from backend
├── scripts/check-env-example.mjs    # exists
└── src/                             # NEW (only src/config exists today)
    ├── navigation/{RootNavigator,AuthStack,AppDrawer,TabNavigator,types}.tsx
    ├── theme/
    │   ├── palette.ts               # raw scales — never imported by a component
    │   ├── semantic.ts              # roles per appearance: light + dark maps
    │   ├── scale.ts                 # spacing, radii, typography (appearance-independent)
    │   ├── navigation-theme.ts      # React Navigation theme built from the same roles
    │   └── index.ts
    ├── components/ui/{Button,Input,Card,Sheet,Toast,Skeleton}.tsx
    ├── components/{ErrorBoundary,OfflineBanner}.tsx
    ├── store/{auth.store.ts,appearance.store.ts}
    ├── config/                      # exists — env
    ├── lib/
    │   ├── api/{client.ts,generated.ts,errors.ts,endpoints/{auth,users}.ts}
    │   ├── query/{client.ts,persister.ts,setup.ts}
    │   └── storage/{mmkv.ts,keychain.ts}
    └── features/
        ├── auth/{api,hooks,screens}/…       # SignIn, SignUp, ForgotPassword
        └── profile/{api,hooks,services,screens}/…   # the reference slice
```

**Structure Decision**: Two independent trees, exactly as PRD §3 and §6 prescribe and as the already-configured boundary lint rules expect. The `app/src` element patterns in `app/eslint.config.mjs` (`src/features/*/screens/**`, `src/lib/api/**`, `src/domain/**`, …) and the backend's (`src/modules/*/domain/**`, `src/infrastructure/**`, …) were written and verified against fixtures during base setup, so every directory above already has a declared layer. `boundaries/no-unknown-files` will reject any directory not in that list, which is the intended forcing function.

`app/src/domain/` is deliberately **not** created in this feature — nothing here is cross-feature pure logic. It arrives with `002-food-catalog`.

## Theme architecture

The token system is ordered **before** the component set in the task list, not alongside it. Every component in this release consumes it, so building components first means rebuilding them.

**Two layers, and components only ever see the second.**

```
palette.ts    gray.50 … gray.950, brand.500, red.600 …   ← never imported by a component
semantic.ts   { light: { surface: gray.50,  text.primary: gray.900, border: gray.200, … },
                dark:  { surface: gray.950, text.primary: gray.50,  border: gray.800, … } }
```

A component writes `bg-surface` or `text-primary`. It never writes `bg-gray-900`, never writes a `dark:` variant, and never branches on the current appearance. The `dark:` mapping lives once, where the semantic roles are defined. This is what makes SC-013 checkable: a component containing a colour literal or an appearance conditional is a defect regardless of how it looks.

`scale.ts` holds spacing, radii, and typography, which do not vary by appearance and so are not duplicated across the two maps.

**Preference and persistence.** `appearance.store.ts` holds one of `light | dark | system`, defaulting to `system` (FR-031). It is persisted to **MMKV, not the keychain** — an appearance choice is a device preference, not a credential. MMKV is synchronous, so the stored value is read at module initialisation and applied before the first render, which is what satisfies FR-033 and SC-014's "zero frames in the wrong appearance". An async store would guarantee a visible flash.

**Two integration points that are easy to miss and both look like bugs:**

1. **React Navigation carries its own theme.** Its navigators paint their own backgrounds, headers, and card backgrounds. If it is not fed from the same semantic roles, screen content flips appearance while the header and the gap behind the tab bar do not. `navigation-theme.ts` exists solely to derive its theme object from `semantic.ts`.
2. **The status bar is separate again.** Its content style must flip with the appearance, or dark text sits on a dark bar and becomes invisible.

**Signed-out surfaces are in scope.** The auth screens are built in this release, so light and dark must be correct there too — not only inside the shell. The preference outlives sign-out (spec Edge Cases), because it belongs to the device.

**Deliberately per-device, not per-account.** No column, no endpoint, no sync. This matches how the operating system's own setting behaves, and means a phone in dark and a tablet in light is normal rather than a bug. The cost is that a new device starts at `system` rather than inheriting a choice — accepted, and recorded in the spec's Edge Cases. If cross-device sync is wanted later it is a `users` column plus a field on `PATCH /users/me`, and the store becomes the cache rather than the source.

**No new dependency.** NativeWind supplies the appearance variant, MMKV the persistence, Zustand the state — all three are already in this feature for other reasons. The exact NativeWind API for setting and reading the appearance must be confirmed against the installed package's typings (see research §13), the same discipline applied to TypeORM.

## Complexity Tracking

No constitution violations. Nothing to justify.
