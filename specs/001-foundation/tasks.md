---
description: "Task list for 001-foundation"
---

# Tasks: Foundation — Account Access and App Shell

**Input**: Design documents from `/specs/001-foundation/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: **No test tasks are included**, at the owner's explicit instruction ("skip the tests always"). See the note at the bottom of this file — this contradicts the constitution's Testing Requirements section, and the contradiction is recorded rather than resolved silently.

**Organization**: Grouped by user story. Every task carries a project tag, and no task edits both projects, per constitution Principle 0. Within a story, `[backend]` tasks come before the `[app]` tasks that consume them.

## Format: `[ID] [P?] [Story] [project] Description`

- **[P]**: parallelisable — different files, no dependency on an incomplete task
- **[Story]**: US1–US6, mapping to the six user stories in spec.md
- **[project]**: `[backend]`, `[app]`, or `[repo]` for root-level files

---

## Phase 1: Setup

**Purpose**: Dependencies, native configuration, and the two toolchain gaps left open in PRD §7.

- [x] T001 [backend] Install runtime deps in `backend/`: `typeorm@^1.1.0`, `@nestjs/typeorm@^11`, `pg@^8.22`, `nestjs-zod@^5`, `zod@^4`, `@nestjs/swagger@^11`, `@nestjs/jwt@^11`, `argon2@^0.45`, `google-auth-library@^10`, `@nestjs/throttler@^6`, `nodemailer@^9`
- [x] T002 [backend] Read the installed TypeORM 1.x typings and changelog under `backend/node_modules/typeorm`, and append the 0.3.x→1.x API deltas that affect DataSource, entities, and migrations to `specs/001-foundation/research.md` §1. **Do this before T010** — every remembered example, including the `nestjs-best-practices` skill's snippets, is 0.3.x-shaped
- [x] T003 [P] [app] Install navigation deps in `app/`: `@react-navigation/native@^7`, `native-stack@^7`, `bottom-tabs@^7`, `drawer@^7`, `react-native-screens@^4`, `react-native-gesture-handler@^3`, `react-native-reanimated@^4`; wire the reanimated babel plugin in `app/babel.config.js` and the gesture-handler import at the top of `app/index.js`
- [x] T004 [P] [app] Install data deps in `app/`: `@tanstack/react-query@^5`, `@tanstack/react-query-persist-client@^5`, `react-native-mmkv@^4`, `react-native-keychain@^10`, `axios@^1.18`, `zustand@^5`, `@react-native-community/netinfo`
- [x] T005 [P] [app] Install `nativewind@^4.2.6` with **`tailwindcss@3.4.19` pinned, not 4.x** (research §2 — v4 dropped `tailwind.config.js`, which NativeWind needs); create `app/tailwind.config.js` and wire the NativeWind babel/metro plugins
- [ ] T006 [app] **BLOCKED on Google console access** — package install and the Info.plist/Gradle edits can be done, but registering each signing key's SHA-1 and obtaining the client ids require console access. Install `@react-native-google-signin/google-signin@^16` and complete native setup: iOS URL scheme in `app/ios/CalorieAI/Info.plist` + `pod install`; Android Gradle config; register each signing key's SHA-1 in the Google console; pass the **web** client id as `webClientId` so the token audience matches what the server verifies
- [x] T007 [P] [app] Install `openapi-typescript@^7` as a dev dep and add the `api:types` script to `app/package.json` per contracts/README.md — *script added; becomes runnable once `app/openapi.json` exists at T049*
- [x] T008 [P] [backend] Add scripts to `backend/package.json`: `openapi:emit`, and `typeorm` wrapping the CLI against the standalone DataSource — *entries added; `typeorm` becomes runnable at T013 (data-source.ts), `openapi:emit` at T023 (Swagger wiring) plus its emit script*
- [x] T009 [app] Confirm NativeWind 4's appearance API against `app/node_modules/nativewind` typings — how to set the appearance imperatively, how `system` mode behaves, whether `darkMode` needs configuring — and record it in research.md §13 before T024
- [x] T010 [P] [backend] Enable `strict` and `noUncheckedIndexedAccess` in `backend/tsconfig.json`; fix resulting errors (PRD §7 open item)
- [x] T011 [P] [app] Enable `noUncheckedIndexedAccess` in `app/tsconfig.json`; fix resulting errors (PRD §7 open item)
- [x] T012 [P] [repo] Add `.github/workflows/ci.yml` with two independent jobs, one per project, each running `npm run verify`; the app job additionally runs `npm run api:types` then `git diff --exit-code src/lib/api/generated.ts`; both jobs `cp .env.example .env` first (PRD §7 open item)

**Checkpoint**: both projects install and `npm run verify` passes in each.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database, contract pipeline, error vocabulary, app foundation, and the design token system. **No user story can start until this is done.**

**⚠️ The token system (T024–T027) is here, not in US6.** Every component in this release consumes it. Building components first means rebuilding them, which is why the P3 toggle and the non-optional token architecture live in different phases.

### Backend foundation

- [x] T013 [backend] Create the standalone DataSource in `backend/src/database/data-source.ts`, `synchronize: false`, entity glob over `src/database/entities/*.entity.ts`, migrations dir `src/database/migrations`, SSL and logging from validated env
- [x] T014 [backend] Create `backend/src/database/database.module.ts` wiring `TypeOrmModule.forRootAsync` from `ConfigService`, and register it in `backend/src/app.module.ts`
- [x] T015 [P] [backend] Create `base.entity.ts` (id, created_at, updated_at) and the `users` entity in `backend/src/database/entities/` per data-model.md: uuid PK, case-insensitively unique email, nullable `display_name`, timestamps. **No `email_verified` column** (FR-005)
- [x] T016 [P] [backend] Create `auth_identities` entity in `backend/src/database/entities/identity.entity.ts`: `UNIQUE(user_id)` enforcing one identity per person (FR-007), `UNIQUE(provider, provider_subject)`, and the check constraint tying `password_hash`/`provider_subject` to `provider`
- [x] T017 [P] [backend] Create `sessions` entity in `backend/src/database/entities/session.entity.ts`: unique `token_hash`, `expires_at`, `used_at`, `revoked_at`, self-referencing `replaced_by_id`
- [x] T018 [P] [backend] Create `password_resets` entity in `backend/src/database/entities/password-reset.entity.ts`: unique `token_hash`, `expires_at`, `used_at`
- [x] T019 [backend] Generate the first migration into `backend/src/database/migrations/`, then **read the generated SQL before committing** and verify every unique constraint from data-model.md is present, `down` reverses `up`, and re-running is a no-op (depends on T013–T018)
- [x] T020 [P] [backend] Define the error contract in `backend/src/contracts/error.contract.ts` and the domain error base with the stable codes in `backend/src/common/errors/domain-error.ts`, per contracts/README.md
- [x] T021 [backend] Implement the global exception filter in `backend/src/common/filters/all-exceptions.filter.ts` mapping domain errors to the single response shape, leaking no internal detail on 500, and register it in `backend/src/main.ts` (FR-027)
- [x] T022 [P] [backend] Add the request-logging interceptor in `backend/src/common/interceptors/request-logging.interceptor.ts` — method, path, status, duration only, never bodies, tokens, or email addresses
- [x] T023 [backend] Configure `ThrottlerModule` in `backend/src/app.module.ts` and wire `nestjs-zod` global validation + Swagger document generation in `backend/src/main.ts` (FR-030)

### App foundation — design tokens first

- [x] T024 [P] [app] Create the raw palette in `app/src/theme/palette.ts`. Scales only, no semantic names. **No component may import this file** (Principle XVI)
- [x] T025 [app] Create semantic roles in `app/src/theme/semantic.ts` — `surface`, `text.primary`, `text.muted`, `border`, `danger`, and so on — with a complete `light` and `dark` map. This is the **only** file where the light-to-dark mapping exists (depends on T024)
- [x] T026 [P] [app] Create appearance-independent scales in `app/src/theme/scale.ts`: spacing, radii, typography. Not duplicated across appearances
- [x] T027 [app] Wire the semantic roles into `app/tailwind.config.js` so `bg-surface` and `text-primary` resolve, and derive the React Navigation theme object in `app/src/theme/navigation-theme.ts` from the same roles (research §13 — chrome and content must not disagree)

### App foundation — storage, data, client

- [x] T028 [P] [app] Create `app/src/lib/storage/mmkv.ts` (typed synchronous wrapper) and `app/src/lib/storage/keychain.ts` (session material only, never preferences)
- [x] T029 [app] Create the query client and MMKV persister in `app/src/lib/query/client.ts` and `persister.ts`. **Queries only** — do not persist the mutation cache and do not use mutation resumption (Principle XIV)
- [x] T030 [app] Wire lifecycle managers in `app/src/lib/query/setup.ts`: `onlineManager` from NetInfo, `focusManager` from `AppState`. Without this, refetch-on-focus and offline pausing silently do nothing
- [x] T031 [app] Create the Axios instance and error normalisation in `app/src/lib/api/client.ts` and `app/src/lib/api/errors.ts`, mapping the backend error codes from contracts/README.md to discriminable app-side errors (FR-027)
- [x] T032 [app] Create the auth store in `app/src/store/auth.store.ts` with exactly three states — `restoring | authenticated | anonymous` — hydrated from keychain at launch and never itself persisted (FR-015)
- [x] T033 [P] [app] Build the base component set on semantic tokens in `app/src/components/ui/`: `Button.tsx`, `Input.tsx`, `Card.tsx`, `Skeleton.tsx`. No colour literals, no appearance conditionals (depends on T025, T027)
- [x] T034 [app] Create the root navigator in `app/src/navigation/RootNavigator.tsx` with the three-state switch and typed param lists in `app/src/navigation/types.ts`, rendering a splash while `restoring` so no signed-out screen shows during restoration (FR-015)

**Checkpoint**: backend boots with a migrated database and a health-checkable error shape; app launches into a themed splash with a working query client. User stories can now begin.

---

## Phase 3: User Story 1 — Create an account and get in (Priority: P1) 🎯 MVP

**Goal**: A new person registers by email or Google, or recovers a password, and lands in the shell immediately with no verification step.

**Independent Test**: Register by both routes on a device; confirm arrival at the shell, that a second route on the same address is refused, and that a reset link sets a new password.

### Backend

- [x] T035 [P] [backend] Declare the auth ports in `backend/src/auth/ports/`: `google-identity.port.ts`, `mailer.port.ts`, `password-hasher.port.ts` — external systems only (Principle VIII — application code depends on these, never an SDK)
- [x] T036 [P] [backend] Implement `UsersService` skeleton in `backend/src/users/users.service.ts` injecting the `User` repository directly
- [x] T037 [P] [backend] Implement the argon2id hasher in `backend/src/auth/argon2-password-hasher.ts`, with the chosen cost parameters commented as a security decision (research §4)
- [x] T038 [P] [backend] Implement the Google adapter in `backend/src/integrations/identity/google-identity.adapter.ts` verifying signature, issuer, audience against `GOOGLE_CLIENT_ID`, and expiry; return subject, email, and the provider's `email_verified` claim
- [x] T039 [P] [backend] Implement the mailer adapter in `backend/src/integrations/mail/nodemailer.adapter.ts` from `SMTP_URL` and `MAIL_FROM`
- [x] T040 [P] [backend] Wire `TypeOrmModule.forFeature` in `backend/src/auth/auth.module.ts` and `backend/src/users/users.module.ts`; services inject repositories directly (no repository ports — constitution 3.1.0)
- [x] T041 [P] [backend] Define the auth and user zod contracts in `backend/src/contracts/auth.contract.ts` and `user.contract.ts` — register, login, google, refresh, logout, reset-request, reset, and the `User`, `Tokens`, `Session` shapes from contracts/endpoints.md
- [x] T042 [backend] Implement registration in `backend/src/auth/auth.service.ts`: create user + identity + first session in **one transaction**, reject a taken address with `email_already_registered`, enforce the 12-character minimum (FR-001, FR-002, FR-006, FR-009)
- [x] T043 [backend] Implement password sign-in in the same service, returning `invalid_credentials` identically for an unknown address and a wrong password, and for an address held by a Google account (contracts/endpoints.md)
- [x] T044 [backend] Implement Google sign-in in the same service: sign in an existing Google identity, create an account for a new address, and **refuse with `identity_route_conflict`** when the address belongs to a password account — creating no second account (FR-007, FR-008, SC-011)
- [x] T045 [backend] Implement password reset in `backend/src/auth/password-reset.service.ts`: identical response and timing for registered and unregistered addresses, rate limit applied **before** the account lookup, lookup and send off the request path, single-use expiring token, and revoke the user's sessions on success (FR-010, FR-011, FR-031)
- [x] T046 [backend] Implement the auth controller in `backend/src/auth/auth.controller.ts` for register, login, google, reset-request, and reset, with per-route throttles
- [x] T047 [backend] Implement the health module in `backend/src/health/` returning `{status, database}` and 503 when the database is unreachable
- [x] T048 [backend] Run `npm run openapi:emit` and commit `backend/openapi.json`

### App

- [x] T049 [app] Copy `backend/openapi.json` to `app/openapi.json`, run `npm run api:types`, and commit both plus `app/src/lib/api/generated.ts` (Principle VI — never hand-edit the generated file)
- [x] T050 [P] [app] Implement typed endpoint functions in `app/src/lib/api/endpoints/auth.ts` against the generated types
- [x] T051 [P] [app] Implement auth query hooks in `app/src/features/auth/api/` — `useRegister`, `useLogin`, `useGoogleSignIn`, `useRequestPasswordReset`, `useResetPassword`. Fetching and cache invalidation only, no business rules (Principle I)
- [x] T052 [app] Implement the orchestration hooks in `app/src/features/auth/hooks/` — `useSignUp`, `useSignIn`, `useForgotPassword` — composing the query hooks with the auth store and exposing a flat interface
- [x] T053 [P] [app] Build the auth screens in `app/src/features/auth/screens/`: `SignInScreen.tsx`, `SignUpScreen.tsx`, `ForgotPasswordScreen.tsx`. Each imports exactly one feature hook plus UI components and types (Principle I). **Correct in both appearances** — signed-out surfaces are the easiest to leave light-only
- [x] T054 [app] Create `app/src/navigation/AuthStack.tsx` and render it from the `anonymous` branch of `RootNavigator`, with no reachable route back into the shell (FR-022)
- [x] T055 [app] Surface `identity_route_conflict` on the sign-in screen as a message naming the route to use, and `email_already_registered` on sign-up offering sign-in and reset (FR-009, SC-012)

**Checkpoint**: registration and sign-in work by both routes on a device; the wrong route is refused with an actionable message; password reset completes.

---

## Phase 4: User Story 2 — Stay signed in (Priority: P1)

**Goal**: Sessions survive restarts, renew invisibly, and never sign a person out as a side effect.

**Independent Test**: Force-quit and reopen with no sign-in screen shown; expire the access token with several screens open and confirm exactly one refresh occurs.

**⚠️ T056 and T059 are two halves of one mechanism.** Rotation with reuse detection plus an unsynchronised client refresh will revoke the chain and sign users out — the exact defect SC-003 exists to catch. Implement and verify them together.

### Backend

- [x] T056 [backend] Implement session issue, rotation, and reuse detection in `backend/src/auth/session.service.ts`: opaque refresh token stored as a SHA-256 hash, rotated on every exchange, and presenting an already-used or revoked row revokes the whole `replaced_by_id` chain (FR-013, research §5)
- [x] T057 [backend] Add refresh and logout routes to `backend/src/auth/auth.controller.ts`; logout is idempotent and returns 204 for an unknown or already-revoked token
- [x] T058 [P] [backend] Implement `JwtAuthGuard` in `backend/src/common/guards/jwt-auth.guard.ts` returning `unauthenticated` for a missing or invalid access token, and apply it to protected routes

### App

- [x] T059 [app] Implement single-flight refresh in the `app/src/lib/api/client.ts` response interceptor: the first 401 starts the refresh and stores its promise, concurrent 401s await that same promise then replay their original request. **The refresh call itself must bypass the interceptor** or a failing refresh recurses (FR-012, SC-003)
- [x] T060 [app] Implement session persistence and restore: write tokens to keychain on sign-in, read them at launch to resolve the three-state store, and clear them on sign-out regardless of the logout response (FR-014, FR-016)
- [x] T061 [app] Handle terminal session failure — on `session_invalid` from refresh, clear keychain, return to `anonymous`, and explain why; no partially-signed-in state reachable (Story 2 scenario 4)
- [x] T062 [app] Re-run `npm run api:types` after T057's contract additions — **no-op, verified**: T056/T057 changed only `rotate`'s behaviour, not the `TokensResponseDto` shape, so the re-emitted `openapi.json` was byte-identical and `generated.ts` needed no change

**Checkpoint**: quickstart steps 6–9 pass, including the concurrent-refresh count.

---

## Phase 5: User Story 3 — Move around the app (Priority: P2)

**Goal**: Four daily destinations and six occasional ones, with no item in both and no route into the shell while signed out.

**Independent Test**: Visit every destination in both groups; confirm none appears twice and that signed-out access is impossible.

- [x] T063 [app] Create `app/src/navigation/TabNavigator.tsx` with exactly four tabs — Today, Stats, Capture, Profile — themed from `navigation-theme.ts` (FR-017)
- [x] T064 [app] Create `app/src/navigation/AppDrawer.tsx` with Settings, Goals, Food Database, Export, Help, Sign Out, nesting the tab navigator, with no destination duplicated between the two groups (FR-018)
- [x] T065 [P] [app] Create placeholder screens for the tab and drawer destinations under `app/src/features/*/screens/` or `app/src/navigation/placeholders/`. Placeholders only — **no food, meal, camera, or nutrition capability** (FR-037)
- [x] T066 [app] Render `AppDrawer` from the `authenticated` branch of `RootNavigator` and confirm the back gesture cannot reach the auth stack (FR-021, FR-022)
- [x] T067 [app] Add the `linking` configuration to `RootNavigator.tsx` alongside the param lists (PRD §5 — deep links do not fall out of a file tree here) — done in T034; verified present

**Checkpoint**: quickstart steps 12–13 pass.

---

## Phase 6: User Story 4 — Understand what went wrong (Priority: P2)

**Goal**: Connectivity loss is visible, cached reads render, offline writes fail visibly and retryably, and nothing fails silently.

**Independent Test**: In airplane mode, exercise a read and a write; confirm the banner, the cached read, and a retryable write failure that does not appear saved.

- [X] T068 [P] [app] Build `Toast.tsx` and `Sheet.tsx` in `app/src/components/ui/` on semantic tokens, and mount a toast host above the navigator
- [X] T069 [P] [app] Build `app/src/components/OfflineBanner.tsx`, driven by the NetInfo-backed `onlineManager` state, visible wherever a connectivity-requiring action is reachable and appearing within 2 seconds (FR-023, SC-004)
- [X] T070 [P] [app] Build `app/src/components/ErrorBoundary.tsx` presenting a recoverable screen with a way forward, and mount it above the navigator (FR-026)
- [X] T071 [app] Wrap the app in `PersistQueryClientProvider` so cached content renders before any network response, and confirm no screen shows a spinner or empty state for data already retrieved (FR-024, SC-006)
- [X] T072 [app] Implement the offline write path: a data-changing action without connectivity fails with an explicit retryable message, is never queued, and the display reverts to the last stored value rather than showing the unsaved change as applied (FR-025, SC-005)
- [X] T073 [app] Map every backend error code from contracts/README.md to specific user-facing wording, with a generic fallback only for `internal_error` (FR-027)

**Checkpoint**: quickstart steps 14–17 pass.

---

## Phase 7: User Story 5 — View and edit a profile (Priority: P3)

**Goal**: The reference vertical slice — read, change, persist, re-read — through all four layers, as the pattern later features copy.

**Independent Test**: Change the display name, force-quit, reopen, and confirm it persists.

### Backend

- [X] T074 [backend] Implement `UsersService` in `backend/src/users/users.service.ts` against the user repository port, with display-name validation (≤80 chars, trimmed)
- [X] T075 [backend] Implement `GET /users/me` and `PATCH /users/me` in `backend/src/users/users.controller.ts`, guarded, returning `validation_failed` with a stated reason on an invalid name
- [X] T076 [backend] Run `npm run openapi:emit` and commit the updated `backend/openapi.json`

### App

- [X] T077 [app] Copy the snapshot to `app/openapi.json`, run `npm run api:types`, commit the regenerated types
- [X] T078 [P] [app] Implement `app/src/features/profile/api/useMe.ts` and `useUpdateMe.ts` — query and mutation only, with cache invalidation
- [X] T079 [P] [app] Implement `app/src/features/profile/services/display-name.service.ts` — pure validation, no React import (Principle I)
- [X] T080 [app] Implement `app/src/features/profile/hooks/useProfile.ts` composing the query hooks and the service into a flat interface (depends on T078, T079)
- [X] T081 [app] Implement `app/src/features/profile/screens/ProfileScreen.tsx` importing exactly one feature hook plus UI components — the worked example of the four-layer pattern
- [X] T082 [app] Verify `npm run lint` passes with the boundary rules active on these real files; a screen importing a service or a query hook must fail (Principle I)

**Checkpoint**: quickstart steps 18–19 pass, and the boundary lint rules are proven against real code rather than fixtures.

---

## Phase 8: User Story 6 — Choose a light or dark appearance (Priority: P3)

**Goal**: A person picks light, dark, or follow-device; it applies immediately, persists, and never flashes the wrong appearance at launch.

**Independent Test**: Switch to dark, force-quit, reopen — still dark, with no light frame. Then set follow-device and change the device setting.

**Note**: the token architecture this depends on is already done in Phase 2 (T024–T027). This phase adds only the preference, its persistence, and the control.

- [X] T083 [app] Create `app/src/store/appearance.store.ts` holding `light | dark | system`, defaulting to `system`, persisted to **MMKV not keychain** — a preference is not a credential (FR-031, FR-032)
- [X] T084 [app] Read the stored preference **synchronously at module initialisation** and apply it before the first render, so no frame is drawn in the wrong appearance. An async read guarantees a visible flash (FR-033, SC-014)
- [X] T085 [app] Apply the preference to NativeWind's appearance using the API confirmed in T009, and to the React Navigation theme from `navigation-theme.ts`, so chrome and content change together (FR-030)
- [X] T086 [app] Drive the status bar content style from the resolved appearance, so its text stays legible in both (quickstart step 27)
- [X] T087 [app] Follow the device setting while the preference is `system`, without a restart, and **never override an explicit choice** when the device setting changes (FR-034, Story 6 scenario 5, SC-015)
- [X] T088 [app] Build the appearance control on the Settings drawer destination in `app/src/features/settings/screens/SettingsScreen.tsx` with the three options (FR-031)
- [X] T089 [app] Audit every screen and component built in this feature in both appearances, including signed-out screens, sheets, toasts, and the error screen (SC-013)
- [X] T090 [app] Check text-to-background contrast for every text style against both appearance maps, and correct any pair below the standard readability ratio (SC-016)

**Checkpoint**: quickstart steps 20–29 pass, including both grep checks finding nothing.

---

## Phase 9: Polish & Cross-Cutting

- [X] T091 [P] [app] Run the Principle XVI grep checks from quickstart step 28 and eliminate every colour literal and appearance conditional found in `app/src/components` and `app/src/features`
- [X] T092 [P] [backend] Confirm no `typeorm`, `openai`, `cloudinary`, `axios`, or `@nestjs/*` import appears in any `application/` or `domain/` file, by running `npm run lint` with the Principle VIII rules active on real files
- [X] T093 [P] [repo] Update `docs/calorie-tracker-prd-v2.md` §7 to tick the three items completed here: strict TS flags, CI, and the appearance work
- [ ] T094 [app] Walk quickstart.md end to end on a physical iOS device and a physical Android device, recording which of the 29 checks pass — **blocked, no physical device.** Walked on the iOS 18.6 simulator instead; results for all 29 checks are recorded in `verification.md` (17 pass, 4 partial, 3 not verified, 9 blocked). An iOS device build additionally needs `DEVELOPMENT_TEAM` and a non-template bundle id
- [X] T095 [repo] Record the two environmental blockers' status — staging environment and SMTP provider — and confirm which quickstart steps remain unverifiable without them (steps 10, 11, and the definition of done)

---

## Dependencies & Execution Order

### Phase dependencies

- **Phase 1 Setup** — no dependencies. T002 must precede T013–T019; T009 must precede T085.
- **Phase 2 Foundational** — depends on Phase 1. **Blocks every user story.** Within it: T013→T014, T015–T018→T019, T024→T025→T027, T025+T027→T033.
- **Phase 3 US1** — depends on Phase 2. The MVP.
- **Phase 4 US2** — depends on Phase 2; shares the auth module with US1, so sequence it after US1 rather than in parallel.
- **Phase 5 US3** — depends on Phase 2 only. Genuinely parallel with US1/US2.
- **Phase 6 US4** — depends on Phase 2; T071–T072 are more meaningful once US1 provides a real write path.
- **Phase 7 US5** — depends on Phase 2 and on US1 for authentication.
- **Phase 8 US6** — depends on Phase 2's tokens only. Parallel with anything.
- **Phase 9 Polish** — after the stories you intend to ship.

### Backend-before-app, per feature

Constitution Principle 0 requires backend tasks to precede the app tasks that consume them, because the app's types are generated from what the backend emits. The three emit-then-regenerate pairs are T048→T049, T057→T062, and T076→T077. Doing an app task before its backend counterpart means writing against types that do not exist yet.

### Parallel opportunities

- Phase 1: T003, T004, T005, T007, T008, T010, T011, T012 all in parallel after T001.
- Phase 2: the four entities (T015–T018) in parallel; T020, T022, T024, T026, T028 in parallel.
- Phase 3: ports and adapters (T035–T041) in parallel before the services that use them.
- Phase 5 and Phase 8 can run alongside Phase 3 or 4 entirely — different files, no shared state.

### Parallel example: Phase 2 entities

```bash
Task: "Create users entity in backend/src/database/entities/user.entity.ts"
Task: "Create auth_identities entity in backend/src/database/entities/identity.entity.ts"
Task: "Create sessions entity in backend/src/database/entities/session.entity.ts"
Task: "Create password_resets entity in backend/src/database/entities/password-reset.entity.ts"
```

---

## Implementation Strategy

### MVP first

1. Phase 1 Setup → 2. Phase 2 Foundational → 3. Phase 3 US1 → **stop and validate** with quickstart steps 1–5.

US1 alone is a demonstrable product: a person can create an account and get in. It is not yet a *good* one — without US2 they will be signed out when the access token expires — so US2 should follow immediately rather than being treated as optional.

### Incremental delivery

Foundation → US1 (accounts) → US2 (sessions stay alive) → US3 (shell) → US4 (honest failure) → US5 (profile pattern) → US6 (appearance). Each adds value without breaking what came before.

### Suggested order if working alone

Phases in the order written. The two mechanisms most likely to cost a day are the refresh single-flight against rotation (T056 + T059) and the TypeORM 1.x API deltas (T002 + T019) — front-load both rather than discovering them late.

---

## Task summary

| Phase | Story | Tasks | Count |
|---|---|---|---|
| 1 Setup | — | T001–T012 | 12 |
| 2 Foundational | — | T013–T034 | 22 |
| 3 | US1 (P1) | T035–T055 | 21 |
| 4 | US2 (P1) | T056–T062 | 7 |
| 5 | US3 (P2) | T063–T067 | 5 |
| 6 | US4 (P2) | T068–T073 | 6 |
| 7 | US5 (P3) | T074–T082 | 9 |
| 8 | US6 (P3) | T083–T090 | 8 |
| 9 Polish | — | T091–T095 | 5 |
| **Total** | | | **95** |

By project: 36 `[backend]`, 56 `[app]`, 3 `[repo]`. No task edits both projects.

---

## Note on tests

**No test tasks appear in this file, at the owner's explicit instruction.** Recorded here rather than resolved silently, because it contradicts a binding document:

The constitution's **Testing Requirements** section mandates, for a feature like this one: services unit tested with no renderer, feature hooks tested with a mocked query client, application services tested against in-memory fakes rather than a live database, and **one integration test per shipped feature covering the primary happy path**. Principle I's rationale is explicitly that services avoid React imports *so that they are cheap to test* — the boundary exists to make testing possible.

What this costs concretely. Several success criteria are stated as counts over repeated trials — SC-002 (100 of 100 launches with no sign-in screen), SC-003 (zero unexpected sign-outs under concurrent refresh), SC-005 (zero silently dropped offline writes), SC-014 (zero wrong-appearance frames). Those are not realistically verifiable by hand on every change; they are regression tests by nature. Without them, the refresh-mutex-versus-rotation interaction in particular has no guard, and it is the defect most likely to reach users while looking fine in manual testing.

`quickstart.md` is therefore the verification plan of record for this feature — 29 manual checks, with the highest-risk ones marked. T094 walks it on real devices.

**Resolved 2026-07-28 — the constitution was amended.** Version **3.0.0** replaces Testing Requirements with **Verification Requirements**: automated tests are not required by default, each feature's `quickstart.md` walked on real devices is its verification of record, and task lists do not generate test tasks unless asked. A major bump, because it lowers a binding standard rather than adding to one.

**Two carve-outs were deliberately not weakened**, since doing so as a side effect of a task-generation instruction is exactly what Governance forbids:

- **Principle V's safety-rail vectors** remain unit-tested on both sides with a CI fixture diff. That obligation lands in `010-weight-planning`, not here.
- **Principle XI's eval gate** remains required, landing in `008-eval-harness`.

Weakening either needs its own explicit amendment. Nothing in this feature touches either, so this task list is unaffected by the carve-outs.
