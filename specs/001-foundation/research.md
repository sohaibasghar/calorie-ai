# Phase 0 Research: Foundation

**Feature**: `001-foundation` | **Date**: 2026-07-28

Every version below was checked against the registry on 2026-07-28 rather than recalled. Two checks changed the plan materially (TypeORM 1.x, Tailwind 3 vs 4) and are called out as risks.

---

## 1. TypeORM major version

**Decision**: TypeORM **1.1.0** with `@nestjs/typeorm` 11.0.3 and `pg` 8.22.

**Rationale**: `@nestjs/typeorm@11.0.3` declares `typeorm: "^0.3.0 || ^1.0.0-dev"`, so 1.x is supported rather than merely tolerated. Starting a new project on the previous major to match old tutorials would mean a migration later for no present benefit.

**Risk, and it is the largest one in this feature**: TypeORM sat on 0.3.x for years, so effectively every tutorial, StackOverflow answer, and LLM recollection — **including the `nestjs-best-practices` skill's own snippets** — describes 0.3.x APIs. Expect `DataSource` construction, migration generation, and repository APIs to differ from any remembered example.

**Mitigation**: before writing entity or DataSource code, read the installed package's own typings and its `CHANGELOG`/migration notes in `backend/node_modules/typeorm`. Treat any 0.3.x-shaped example, skill snippet included, as unverified. The first migration is the checkpoint: if `migration:generate` produces sensible SQL for three tables, the setup is right.

**Alternatives considered**: Prisma and Drizzle — both rejected by the constitution and PRD, which name TypeORM. Pinning `typeorm@0.3.x` — rejected: `@nestjs/typeorm@11` supports 1.x, and deliberately starting on a superseded major buys nothing.

### 1.x API deltas, verified against the installed package (T002)

Installed: `typeorm@1.1.0`. Checked by reading `backend/node_modules/typeorm` rather than by recall. Good news first — **most of what the plan assumed is intact**:

- `DataSource` exists and takes a single options argument. All the decorators the data model needs are present: `Entity`, `Column`, `PrimaryGeneratedColumn`, `Index`, `Unique`, `Check`, `ManyToOne`, `OneToOne`, `JoinColumn`, `CreateDateColumn`, `UpdateDateColumn`, plus `Repository` and `EntityManager`.
- Options still include `synchronize`, `migrations`, `migrationsRun`, `entities`, and `logging`, so the DataSource shape in the plan holds. Postgres credentials still accept `url` and `ssl`, so `DATABASE_URL` and `DATABASE_SSL` map straight across.
- The CLI still ships `migration:generate`, `migration:run`, `migration:revert`, and `migration:show`.

**Deltas that will break a 0.3.x-shaped example:**

| 0.3.x | 1.1.0 | Impact |
|---|---|---|
| `PostgresConnectionOptions` | **`PostgresDataSourceOptions`** | The old type name is gone entirely. Typing the DataSource options against the old name fails to compile |
| `Connection` | **removed** | No legacy alias; `typeorm.Connection` is `undefined` at runtime |
| `createConnection()` | **removed** | `typeorm.createConnection` is `undefined`. Only `new DataSource(...)` remains |

`MigrationInterface` and `QueryRunner` are type-only exports, so they are absent from the runtime export list — that is expected, not a delta.

**Practical consequence**: the `nestjs-best-practices` skill's database snippets use `TypeOrmModule.forRoot` shapes that are still valid, but any example reaching for `createConnection` or `Connection` — which is most pre-1.0 material — is dead code here. Verify against typings when writing T013 and T019 rather than pattern-matching from memory.

---

## 2. Tailwind version under NativeWind

**Decision**: `nativewind@4.2.6` with **`tailwindcss@3.4.19`**, not the latest 4.3.3.

**Rationale**: NativeWind 4 declares `tailwindcss: ">3.3.0"`, which admits v4 numerically, but Tailwind v4 replaced the JavaScript `tailwind.config.js` with CSS-first configuration. NativeWind 4 consumes a JS config and preset. Installing Tailwind 4 satisfies the peer range and then fails at build in a way that looks like a NativeWind bug.

**Verification before relying on this**: after installing, confirm a token class resolves in a running app. If NativeWind 4.2.6 turns out to support Tailwind 4, the pin can be lifted — but the pin is the safe default and costs nothing.

**Alternatives considered**: Tailwind 4 with NativeWind — rejected, config model mismatch. Plain `StyleSheet` with a token object and no Tailwind — viable and simpler, rejected because PRD §4 chooses NativeWind for familiarity, and `react-native-reusables` assumes it.

---

## 3. Google sign-in without Expo

**Decision**: `@react-native-google-signin/google-signin@16.1.4` on the device; `google-auth-library@10.9.1` server-side to verify the returned ID token against `GOOGLE_CLIENT_ID`.

**Rationale**: The library is the standard bare-RN implementation and needs no Expo modules, satisfying Principle XVIII. The device obtains an ID token; the server verifies its signature, issuer, audience, and expiry, and reads the email and the provider's `email_verified` claim. Nothing is trusted from the device beyond the token itself.

**Native setup required** (the bare-RN tax PRD §4 warns about): iOS needs the URL scheme in `Info.plist` and `pod install`; Android needs the SHA-1 fingerprints of each signing key registered in the Google console, and the **web** client id — not the Android one — passed as `webClientId` so the ID token audience matches what the server verifies.

**Consequence of the clarification decisions**: because identities are never linked (FR-007) and addresses are unverified, the server must check for an existing password identity on the token's email and refuse with a distinct error code (FR-008) rather than creating a second account. The provider's `email_verified` claim is still read, but only to decide the refusal is safe to explain.

**Alternatives considered**: a raw OAuth authorization-code flow — rejected, far more work and worse UX for no gain. `expo-auth-session` — forbidden by Principle XVIII.

---

## 4. Password hashing

**Decision**: `argon2@0.45.1` with the argon2id variant, per PRD §7.

**Rationale**: argon2id is the current recommendation for password hashing, resisting both GPU and side-channel attack. The package is a native binding, which is fine server-side.

**Parameters**: use the library's defaults as a floor and tune memory cost against the deploy target's available RAM; record the chosen parameters in code with a comment, because they are a security decision that a future reader must not silently weaken. Hashes are self-describing, so parameters can be raised later and rehash-on-verify handled incrementally.

**Alternatives considered**: bcrypt — acceptable but weaker against GPU attack and capped at 72 bytes. `@node-rs/argon2` — a prebuilt-binary alternative worth switching to if `argon2`'s native build causes CI friction; behaviourally equivalent.

---

## 5. Session model — access and refresh

**Decision**: Short-lived access JWT (~15 min) signed with `JWT_ACCESS_SECRET`, plus an opaque refresh token (~30 days) stored **hashed** in `sessions`, rotated on every use.

**Rationale**: FR-013 requires the previous refresh material to be invalid after exchange, so a captured copy cannot be replayed. That demands server-side state, which rules out a self-contained refresh JWT. Storing only a hash means a database disclosure does not yield usable refresh tokens.

**Rotation with reuse detection**: on exchange, mark the presented row used and issue a new row. If an already-used row is presented again, that is either a race or theft — revoke the whole chain and force sign-in. This is stricter than FR-013 requires and is worth the small extra work, since it converts a stolen token into a detected event.

**Alternatives considered**: refresh JWTs with a denylist — same storage need, worse revocation. Long-lived access tokens with no refresh — rejected, breaks FR-011 and FR-016.

---

## 6. Serialising concurrent refresh in the app

**Decision**: A single-flight promise in the Axios response interceptor. The first 401 starts the refresh and stores its promise; concurrent 401s await that same promise, then replay their original request with the new token.

**Rationale**: FR-012 and SC-003 require N concurrent 401s to produce exactly one refresh and zero sign-outs. Without single-flight, five in-flight requests trigger five rotations, four of which present an already-used token — which, with the reuse detection above, would revoke the chain and sign the user out. **The two decisions interact, and getting this wrong is the specific defect SC-003 exists to catch.**

**Also required**: the refresh call itself must bypass the interceptor, or a failing refresh recurses.

**Alternatives considered**: a queue of pending requests — equivalent, more code. Retry-with-backoff and no coordination — rejected, it is precisely the failure above.

---

## 7. Query cache persistence

**Decision**: `PersistQueryClientProvider` from `@tanstack/react-query-persist-client` with a synchronous persister over `react-native-mmkv@4.3`. **Queries only** — the mutation cache is not persisted, and `PersistQueryClientProvider`'s mutation resumption is not used.

**Rationale**: Principle XIV requires cache-first reads and forbids a resumable write queue. MMKV is synchronous and fast enough to hydrate before first paint, satisfying SC-006. Persisting mutations would reintroduce the offline write queue that was explicitly descoped, with the failure mode of writes replaying days later.

**Also required**: wire `onlineManager` to NetInfo and `focusManager` to `AppState`, per PRD §4. Without this, refetch-on-focus and offline pausing silently do nothing — the class of defect that looks like it works.

**Alternatives considered**: AsyncStorage persister — slower, likely to miss SC-006. No persistence — fails Principle XIV and SC-006.

---

## 8. Session material storage on the device

**Decision**: `react-native-keychain@10` for the refresh token and access token; MMKV for the persisted query cache only.

**Rationale**: FR-014 requires OS-protected credential storage, not general application storage. Keychain on iOS and Keystore-backed storage on Android. MMKV is not encrypted by default and is the wrong home for credentials.

**Note on the auth store**: Zustand holds the in-memory session and the three-state status. It is hydrated from the keychain at launch and is never itself persisted, which is what keeps FR-015's exactly-three-states honest — the store starts in `restoring` on every cold start.

**Alternatives considered**: encrypted MMKV — possible, but keychain is the platform-sanctioned store and the constitution names it. Storing tokens in the query cache — rejected outright; they are not server state.

---

## 9. Validation and the contract

**Decision**: zod schemas in `backend/src/contracts`, exposed through `nestjs-zod@5` for both request validation and the Swagger document, emitted by an `openapi:emit` script to `backend/openapi.json`, copied to `app/openapi.json`, and turned into `app/src/lib/api/generated.ts` by `openapi-typescript@7.13`.

**Rationale**: Principle VI requires one definition driving validation, documentation, and the client's types. This is the only arrangement that does all three from a single source.

**Conflict with the skill, recorded**: `nestjs-best-practices → security-validate-all-input` prescribes class-validator. It cannot feed the OpenAPI document that generates the app's types. The constitution wins.

**Alternatives considered**: class-validator plus hand-written app types — rejected by Principle VI, and mirror types compile while being wrong.

---

## 10. Rate limiting

**Decision**: `@nestjs/throttler@6.5` on registration, sign-in, and password reset, keyed by both client address and submitted email.

**Rationale**: FR-030 and FR-031. The reset path additionally requires the limit to behave identically for registered and unregistered addresses, or the limiter itself becomes the disclosure channel that FR-010 forbids — so the limit must be applied **before** the account lookup, not after.

**Alternatives considered**: gateway-level limiting — appropriate later, but it cannot express the reset-path equivalence requirement, which is application logic.

---

## 11. Outbound email

**Decision**: `nodemailer@9` behind a `MailerPort`, configured from `SMTP_URL` and `MAIL_FROM`, used only for password reset.

**Rationale**: Verification email is gone, so reset is the sole outbound message. A port keeps the SDK out of application services (Principle VIII) and lets tests assert "a reset message was sent to X" without a network.

**Open operational item**: no real SMTP provider is chosen or provisioned. Local development can use a catcher (Mailpit or similar) via `SMTP_URL`. **A real provider must exist before SC-001 can be demonstrated against staging** — this is one of the two environmental blockers the spec already records.

---

## 12. Testing approach

**Decision**: `backend` uses jest with `@nestjs/testing`, application services tested against in-memory fake repositories, plus Supertest e2e for the auth flows. `app` uses jest with two projects — `node` for pure code, `react-native` preset for components — with `@testing-library/react-native@14`.

**Rationale**: Principle VIII's repository ports exist so services test without a database; the testing requirements section mandates in-memory fakes. The app's two-project split is already configured in principle by the plan for `src/domain`, and keeps pure tests fast.

**Known constraint**: `npm run test:e2e` boots `AppModule`, so it needs a valid `.env`; CI must `cp .env.example .env` or supply variables. Already recorded in `docs/` and CLAUDE.md.

---

## 13. Appearance switching and token architecture

**Decision**: Two-layer tokens — raw palette, then semantic roles defined once per appearance. Preference held in Zustand as `light | dark | system`, defaulting to `system`, persisted to MMKV and read synchronously at module init. NativeWind supplies the appearance variant. No new dependency.

**Rationale**: Components must not branch on the appearance. If a component contains `theme === 'dark' ? a : b`, then every component becomes a place the appearance can be got wrong, and SC-013 becomes unverifiable by inspection. Mapping light and dark once at the semantic layer means a component says `bg-surface` and is correct in both by construction.

MMKV rather than the keychain, because an appearance choice is a preference and not a credential — and because MMKV is synchronous. FR-033 and SC-014 require no frame to be drawn in the wrong appearance, and only a synchronous read before first render achieves that. An async read guarantees a visible flash on every cold start.

### Verified against the installed package (T009)

Installed: `nativewind@4.2.6`. Read from `app/node_modules/nativewind/dist` and its `react-native-css-interop` dependency. **The API is a better fit than the plan assumed:**

```ts
import { colorScheme, useColorScheme } from 'nativewind';

colorScheme.set('light' | 'dark' | 'system');   // exactly our three states
colorScheme.get();                              // resolved 'light' | 'dark'

const { colorScheme, setColorScheme, toggleColorScheme } = useColorScheme();
// colorScheme: 'light' | 'dark' | undefined
```

`colorScheme.set` accepts `'system'` natively, and `get` returns the *resolved* value. Two requirements therefore come almost free:

- **FR-034** (follow the device without a restart) is handled by NativeWind itself while the value is `'system'`. No `Appearance` listener of our own.
- **Story 6 scenario 5** (an explicit choice is never overridden) follows from storing the preference — `'light'`/`'dark'`/`'system'` — rather than the resolved value. Store the *preference*, pass it straight to `colorScheme.set`, and the override behaviour is correct by construction.

**FR-033** (no frame in the wrong appearance) is the one part that is still on us: call `colorScheme.set(storedPreference)` at module initialisation, from the synchronous MMKV read, before the first render.

**`darkMode` does need configuring.** The preset's `dark-mode` plugin branches on the Tailwind `darkMode` config: `"media"` or unset follows the OS only, while `"class"` enables the imperative control we need. Set `darkMode: 'class'` in `app/tailwind.config.js` (T027) or `colorScheme.set` will not take effect.

**Consequence for the store**: `appearance.store.ts` holds the preference and is the source of truth for persistence; NativeWind holds the resolved appearance and is the source of truth for rendering. Components read neither — they read semantic tokens (Principle XVI).

**Two integration points that will look like defects if missed:**

- **React Navigation has its own theme object** and paints navigator backgrounds, headers, and card surfaces from it. Fed separately, the content area flips appearance and the chrome does not. `theme/navigation-theme.ts` derives it from the same semantic roles.
- **The status bar style is separate again**, and must flip or text on it becomes invisible.

**Alternatives considered**:

- *One flat token map with `dark:` variants written in components* — rejected, it spreads the appearance decision across every component and makes SC-013 unenforceable.
- *A React context providing resolved colours* — workable, and the usual approach without NativeWind. Rejected because NativeWind already resolves variants at the style layer, so a context would be a second mechanism doing the same job.
- *Persisting to the keychain* — rejected, wrong tool: a preference is not a secret, and keychain reads are async.
- *Syncing the preference to the account* — rejected for this release. It matches neither how the OS setting behaves nor how people use two devices, and it would add a column, an endpoint field, and a sync path to an already large feature. Recorded as a later option in the plan.
- *A third "high contrast" appearance* — out of scope; the spec sets no accessibility baseline (Clarifications), so adding one appearance for accessibility while declining the rest would be incoherent.

**Note on the interaction with the accessibility decision**: SC-016 requires contrast to meet the standard readability ratio in both appearances. That is a property of the token set — sixteen colour pairs to check once — not of every screen, so it is achievable even though the release sets no broader accessibility baseline. It is worth keeping precisely because dark mode is where contrast most often fails.

## Resolved unknowns

No `NEEDS CLARIFICATION` markers remain. Every technology choice above is either fixed by the constitution and PRD or decided here with a rationale.

## Risks carried into implementation

| Risk | Severity | Handling |
|---|---|---|
| TypeORM 1.x differs from every 0.3.x example, skill snippets included | **High** | Read installed typings first; first migration is the checkpoint |
| NativeWind 4 with Tailwind 4 fails confusingly | Medium | Pin `tailwindcss@3.4.19`; verify one token class renders early |
| Refresh single-flight vs rotation reuse-detection interaction | **High** | Implement together, test concurrently (SC-003) before anything else depends on sessions |
| Native setup for Google sign-in across two platforms and per-environment signing keys | Medium | Budget separate time; nothing else blocks on it |
| No staging environment and no SMTP provider exist | **Blocking for the DoD** | Cannot demonstrate SC-001 or password reset end to end until provisioned |
| `react-native-reusables` documentation is Expo-first | Low | Components are copy-paste; only the install instructions assume Expo |
| React Navigation's own theme not driven from the same tokens — chrome and content disagree | Medium | `theme/navigation-theme.ts`; check headers and the tab-bar surround, not just screen bodies |
| Appearance read asynchronously → visible flash on every cold start | Medium | MMKV synchronous read at module init; SC-014 tests for zero wrong frames |
| NativeWind 4's appearance API differs from recollection | Medium | Read installed typings first, as with TypeORM |
