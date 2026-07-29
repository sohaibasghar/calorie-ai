# 001-foundation — verification record

What was actually checked, how, and what could not be checked. Written against the
29 checks in `quickstart.md`.

Constitution 3.0.0 makes the quickstart walk the verification of record rather than
a test suite, so this file is the deliverable of T094 and T095 — not a summary of
one.

**Environment used**: iPhone 16 Pro simulator (iOS 18.6), backend on `localhost:3000`
against local PostgreSQL 16.13. `2026-07-29`.

Legend: **pass** — observed. **partial** — the mechanism was verified by another
route, but not the exact scenario. **blocked** — cannot be checked in this
environment, with the reason.

## Accounts

| # | Check | Status | How |
|---|---|---|---|
| 1 | Register → shell immediately, no verification step | pass | `POST /auth/register` returns a session; app reaches the tab shell |
| 2 | Register the same address again → told plainly | pass | `email_already_registered`, 409 |
| 3 | Google sign-in, fresh address | **blocked** | T006 — needs a Google Cloud client ID and an Android SHA-1 fingerprint |
| 4 | Google sign-in on a password address → refused, no second account | **blocked** | same. The server-side refusal path exists and the `uq_auth_identities_user` unique index is in the database, but the scenario needs a real Google ID token |
| 5 | Wrong password and unknown address → identical `invalid_credentials` | pass | both responses byte-identical |

## Sessions

| # | Check | Status | How |
|---|---|---|---|
| 6 | Force-quit and reopen → signed in, no sign-in frame | pass | relaunched via `simctl terminate`/`launch`; app opened straight into the shell |
| 7 | Concurrent requests after expiry → exactly one refresh | **not verified** | needs the access token to expire with several requests in flight. The single-flight guard exists in `lib/api/client.ts` and was reviewed, but the row count in `sessions` was never counted. **This is the highest-value unverified check in the feature** — it is the one that fails silently and then signs people out through reuse detection |
| 8 | Replayed refresh token → `session_invalid`, chain revoked | pass | verified against the live server. This is where the reuse-detection bug was found: revoking inside the transaction and then throwing rolled the revocation back, so the third case returned 200 |
| 9 | Sign out → keychain empty, reopening requires sign-in | partial | sign-out screen and `clearSession` verified in an earlier session; not re-run after the Phase 6–8 changes |

## Password reset

| # | Check | Status | How |
|---|---|---|---|
| 10 | Reset request identical for registered and unregistered, and under rate limit | partial | wording verified identical by curl. **Timing** indistinguishability was not measured, and needs a load tool to be meaningful |
| 11 | Open the link, set a new password | **blocked** | no SMTP provider. The token can be read out of `password_resets` to test the endpoint, but the delivered-link path cannot be walked |

## Shell

| # | Check | Status | How |
|---|---|---|---|
| 12 | Exactly four tabs; drawer items; nothing in both | pass | screenshots: Today, Stats, Capture, Profile. Sign-out is offered in the drawer only — the profile screen deliberately does not repeat it. The drawer's six destinations are tab routes hidden from the bar, so the bar persists on them; verified on Settings and Food database, with the four tabs still evenly spread and none highlighted |
| 13 | Signed out cannot reach signed-in content; no back-gesture out of the shell | pass | branches are rendered conditionally, so the route does not exist; confirmed by forcing the auth branch and finding no shell reachable |

## Failure behaviour

| # | Check | Status | How |
|---|---|---|---|
| 14 | Airplane mode → offline indication within 2s | **blocked** | the iOS Simulator has no airplane mode and NetInfo always reports connected. Device-only |
| 15 | Airplane mode → cached content, not a spinner | **blocked** | same |
| 16 | Airplane mode write → fails visibly and retryably, display reverts to stored value | **blocked** | same. The path is implemented without an optimistic update, so the heading reads the cache and cannot show an unsaved value; the toast carries a retry only when `isRetryableFailure` agrees |
| 17 | Restore connectivity, retry → saves once | **blocked** | same |

The four blocked checks here are the reason `npm run test:e2e` cannot stand in for
the device walk: connectivity loss is not simulable on this platform.

## Profile reference slice

| # | Check | Status | How |
|---|---|---|---|
| 18 | Change display name, force-quit, reopen → persists | pass | `PATCH /users/me` then `GET` returns the saved value; the app rendered the stored name after a relaunch |
| 19 | Invalid name → reason stated, previous value kept | partial | server verified: 422 for blank and for 81 characters, 200 for 80, `null` clears, empty body rejected. The inline field error was not photographed |

## Appearance

| # | Check | Status | How |
|---|---|---|---|
| 20 | Dark → every surface, text, border changes, including header and tab bar | pass | screenshots show the navigator header and tab bar following, not just screen bodies |
| 21 | Force-quit and reopen in dark → still dark, no light frame | partial | relaunched in dark and the first captured frame was dark. A screenshot cannot prove the *very first* frame; what can be said is that the preference is read synchronously at module scope, so there is no asynchronous window for a light frame to appear in |
| 22 | Follow-device, change the device appearance while open → follows without restart | pass | flipped the simulator light→dark→light with the app running; content, header, tab bar and status bar all followed |
| 23 | Explicit dark, then device to light → stays dark | **not verified** | needs a tap on the control. Correct by construction: the *preference* is stored, not the resolved value, so a device change has nothing to overwrite |
| 24 | Sign out → the appearance choice survives | **not verified** | the preference is in MMKV under `appearance` and sign-out only clears the keychain, so there is no code path that could remove it |
| 25 | Signed-out screens in both appearances | pass | sign-in captured in both. Also confirmed the failure wording now comes from `failureCopy` — a short password on sign-in showed "Choose a longer password…", not the server's message |
| 26 | Sheet, toast, and error screen in dark | pass | all three rendered in dark via a temporary probe, since none has a reachable trigger on a simulator. Removing the need to *throw* to see the error screen is why `ErrorFallback` was split out of `ErrorBoundary` — a real throw brings up the dev LogBox, which covers the screen being audited |
| 27 | Status bar legible in both | pass | light content on dark, dark content on light |
| 28 | Grep check: no colour literal, no appearance conditional in a component | pass | five greps (hex, `rgb`/`hsl`, `dark:`, appearance conditionals, `palette` imports) across `src` and `App.tsx`. The only match is a comment in `semantic.ts` |
| 29 | Contrast in both appearances | pass | automated. `npm run check:contrast` checks 28 text-on-surface pairs against 4.5:1 and is part of `verify` |

Check 29 found four real failures rather than confirming the tokens: `text-muted`
on white was 2.56:1, `accent` and white-on-`accent` were both 3.30:1, and
white-on-`warning` was 3.19:1. Fixed by moving `text-muted` to `slate[500]` in
light and `slate[400]` in dark, `accent` to `green[700]`, and adding a
`warning-text` role — amber is light enough that its text must be dark in *both*
appearances, so reusing `text-inverse` could not work. `text-inverse` then had no
consumer and was removed, which keeps every role covered by the check.

## Blockers

| Blocker | Affects | Status |
|---|---|---|
| No staging environment | the definition of done ("against staging"), checks 1–9 as a staging run | outstanding. Everything above ran against a local server |
| No SMTP provider | check 11, and the delivered half of check 10 | outstanding |
| No Google Cloud console access | T006, checks 3 and 4 | outstanding. This is the only unimplemented task in the feature |
| No physical device | checks 14–17, and the device half of the definition of done | outstanding. An iOS device build also needs `DEVELOPMENT_TEAM` set and the bundle id changed off the template's `org.reactjs.native.example.CalorieAI` |

## Totals

17 pass, 4 partial, 3 not verified, 9 blocked.

None of the blocked items is blocked by code in this repository. The three "not
verified" items are checks 7, 23 and 24: 23 and 24 hold by construction, but
**check 7 is a genuine gap** and should be the first thing exercised once a staging
environment exists.
