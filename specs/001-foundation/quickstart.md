# Quickstart: Foundation

**Feature**: `001-foundation` | **Date**: 2026-07-28

How to run this feature and how to check it actually works. Backend first — the app's types are generated from what the backend emits.

## Prerequisites

- Node ≥ 22.11, a running PostgreSQL, a running Redis (not used by this feature but required by env validation), and an SMTP catcher such as Mailpit for password reset.
- Xcode with CocoaPods for iOS; Android SDK for Android.
- A Google OAuth client: a **web** client id for the server to verify against, plus an iOS client and an Android client with each signing key's SHA-1 registered.

```bash
npm install                              # root: husky only
cd backend && npm install && cp .env.example .env
cd ../app && npm install && cp .env.example .env && (cd ios && pod install)
```

Fill both `.env` files. Backend refuses to boot on an invalid one and names every problem at once; the app throws at startup naming each missing key.

## Backend

```bash
cd backend
npm run typeorm -- migration:run        # never rely on synchronize; it is false everywhere
npm run start:dev
curl -s localhost:3000/health           # {"status":"ok","database":"up"}
npm run openapi:emit                    # → backend/openapi.json
npm run verify                          # typecheck + lint + format:check + test
```

## App

```bash
cp backend/openapi.json app/openapi.json   # deliberate, reviewable
cd app
npm run api:types                          # → src/lib/api/generated.ts (commit it)
npm run verify                             # includes check:env and the generated-types diff
npm run ios                                # or: npm run android
ENVFILE=.env.staging npm run android       # per-environment build
```

Android emulator reaching a host machine uses `10.0.2.2`, not `localhost`. Set `API_URL` accordingly or sign-in will fail with a connection error that looks like a server problem.

After changing `.env`, restart Metro with `--reset-cache`. Values are inlined at bundle time, so a running bundler keeps serving the old ones.

## Verifying the feature

Ordered so each check builds on the last. The ones marked **⚠** are the defects most likely to be present and invisible.

### Accounts

1. Register with email and password → land on the tab shell immediately, with no verification step anywhere (FR-005, FR-006).
2. Register the same address again → told plainly it is registered, offered sign-in and reset (FR-009).
3. Sign in with Google using a fresh address → account created, shell reached.
4. **⚠** Sign in with Google using the address from step 1 → **refused**, told to use the password, and **no second account created**. Check the database: still one `users` row for that address (FR-008, SC-010).
5. `POST /auth/login` with a wrong password and with an unknown address → identical `invalid_credentials` both times.

### Sessions

6. Force-quit and reopen → signed in, and **no sign-in screen appears at any point**, including for one frame (FR-015, SC-002).
7. **⚠** Wait out the access token, then open a screen that fires several requests at once → exactly **one** refresh occurs and the user stays signed in. Count refresh rows in `sessions`. More than one new row per expiry means the single-flight interceptor is wrong, and reuse detection will eventually sign users out (FR-012, SC-003).
8. Present an already-used refresh token by hand → `session_invalid`, and the whole rotation chain is revoked.
9. Sign out → keychain empty, reopening requires sign-in (FR-016).

### Password reset

10. **⚠** Request a reset for a registered and an unregistered address → responses identical in wording, and indistinguishable in timing. Then exceed the rate limit on both → the limit behaves the same for both (FR-010, FR-031, SC-007).
11. Open the link, set a new password → old sessions revoked, new password works, link cannot be reused.

### Shell

12. Four daily destinations exactly: Today, Stats, Capture, Profile. Drawer has Settings, Goals, Food Database, Export, Help, Sign Out, with **no item in both** (FR-017, FR-018).
13. Signed out, try to reach a signed-in destination → cannot, and no signed-in content flashes (FR-019). Signed in, back-gesture out of the shell → cannot reach sign-in (FR-020).

### Failure behaviour

14. Airplane mode → offline indication within 2 seconds (FR-021, SC-004).
15. Airplane mode, open a screen already loaded → cached content renders, not a spinner or empty state (FR-022, SC-006).
16. **⚠** Airplane mode, change the display name → fails visibly and retryably, and the displayed name **reverts to the stored value** rather than showing the unsaved change as applied (FR-023, FR-024, SC-005).
17. Restore connectivity, retry → saves once, not twice.

### Profile reference slice

18. Change display name, force-quit, reopen → persists (FR-029, SC-010).
19. Save an invalid name → reason stated, previous value kept.

### Appearance

20. Settings → choose dark → every surface, text, border, and icon changes at once. Check the **navigation header and the area behind the tab bar**, not just screen bodies: those come from React Navigation's own theme and are the usual place a half-applied appearance shows (FR-030).
21. **⚠** Force-quit and reopen in dark → still dark, and **no light frame at launch**. Watch the very first frame; a flash here means the preference is being read asynchronously (FR-033, SC-014).
22. Choose follow-my-device, then change the device appearance while the app is open → app follows without a restart (FR-034, SC-015).
23. Choose dark explicitly, then set the device to light → app stays dark. An explicit choice is never overridden (Story 6 scenario 5, SC-015).
24. Sign out → the appearance choice survives, because it belongs to the device not the account.
25. Check the **signed-out screens** in both appearances — sign-in, sign-up, forgot password. They are built in this release and are easy to leave light-only.
26. Open a sheet, a toast, and the error screen in dark → all three are dark, not left in the previous appearance.
27. Check the status bar in both appearances → its content is legible against it, not dark-on-dark.
28. **Grep check**: no colour literal and no appearance conditional in any component.
    ```bash
    cd app && grep -rnE "#[0-9a-fA-F]{3,8}\b" src/components src/features && echo "FAIL: colour literal in a component"
    cd app && grep -rnE "colorScheme *===|appearance *===|isDark \?" src/components src/features && echo "FAIL: component branching on appearance"
    ```
    Both must find nothing. Components read semantic tokens; the light/dark mapping lives once in `src/theme/semantic.ts` (SC-013, Principle XVI).
29. Contrast: check each text style against its background in both appearances (SC-016). Sixteen pairs once, not every screen.

## Definition of done

PRD §7: a new user signs up by email or Google on a **physical device against staging**, reaches the tab shell, kills and reopens the app, is still signed in, has their token refresh transparently, sees an offline banner in airplane mode, and CI is green on both projects.

**Two environmental blockers stand between this plan and that statement**, both already recorded in the spec: no staging environment reachable from a device, and no SMTP provider. Everything above except steps 10, 11, and the staging clause can be verified locally without them.

## Constitution checks that are mechanical

```bash
cd app && npm run lint      # boundaries/dependencies: screens importing services fail
                            # no-restricted-imports: any expo* specifier fails
cd backend && npm run lint  # no-restricted-syntax: synchronize: true fails
                            # no-restricted-imports: SDK in application/domain fails
```

These already work — they were verified against throwaway fixtures during base setup. The first real files in each layer will be checked by them immediately.
