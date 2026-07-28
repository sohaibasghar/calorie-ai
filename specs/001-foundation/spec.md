# Feature Specification: Foundation — Account Access and App Shell

**Feature Branch**: `001-foundation`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §7 (M0 — Starter Kit Scope), §5 (navigation), §1

## Overview

The first release a person can install and sign into. It delivers no nutrition value on purpose: it exists so that every later feature is built on a working account, a stable navigation shell, and honest failure behaviour.

Because it ships nothing a user values, its scope boundary is the point. Anything about food, meals, photographs, or nutrition belongs to a later feature and is explicitly excluded here.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account and get in (Priority: P1)

A new person installs the app, creates an account with either an email address and password or their Google account, confirms ownership of their email address, and arrives at the main app shell.

**Why this priority**: Nothing else in the product is reachable without an account. This is the single story that, on its own, proves the release works end to end.

**Independent Test**: On a physical device against the staging environment, complete sign-up by both routes and confirm arrival at the main shell. Delivers a usable, verifiable account.

**Acceptance Scenarios**:

1. **Given** a person with no account, **When** they submit a valid email address and an acceptable password, **Then** an account is created, a verification email is sent, and they are told what to do next.
2. **Given** a person with no account, **When** they choose to continue with their Google account and approve the request, **Then** an account is created and they arrive at the main shell without a separate verification step.
3. **Given** an unverified email account, **When** the person opens the verification link, **Then** the account becomes verified and they can use the app.
4. **Given** a person who already registered with an email address and password, **When** they later continue with a Google account whose verified email matches, **Then** they reach their existing account rather than creating a second one.
5. **Given** an email address that already has an account, **When** someone attempts to register it again, **Then** the response does not reveal whether the address is registered, and the legitimate owner is offered a path back in.
6. **Given** a password that fails the strength rule, **When** the person submits it, **Then** the specific reason is stated before submission completes.

---

### User Story 2 - Stay signed in (Priority: P1)

A returning person opens the app and is already signed in. Their session renews itself in the background. They are never signed out unexpectedly, and they never see a sign-in screen flash while the app is restoring their session.

**Why this priority**: Equal to P1 with story 1. A food log demands daily use; an app that logs people out is abandoned within a week. This is also the requirement most easily broken by an invisible defect, so it is specified as a first-class story rather than an implicit quality.

**Independent Test**: Sign in, force-quit the app, reopen it, and confirm arrival at the main shell with no sign-in screen shown at any point. Leave the app open past the session lifetime and confirm continued use without interruption.

**Acceptance Scenarios**:

1. **Given** a signed-in person, **When** they force-quit and reopen the app, **Then** they arrive signed in and no sign-in screen is displayed at any point during launch.
2. **Given** a signed-in person whose short-lived session has expired, **When** they perform any action requiring their identity, **Then** the session renews without their involvement and the action completes.
3. **Given** a signed-in person with several screens open, **When** the session expires and multiple screens request data at once, **Then** the session is renewed once and every request completes; the person is not signed out.
4. **Given** a person whose long-lived session has been revoked or has expired, **When** they open the app, **Then** they are returned to sign-in with an explanation, and no partially-signed-in state is reachable.
5. **Given** a signed-in person, **When** they choose to sign out, **Then** all stored session material is discarded and reopening the app requires signing in again.

---

### User Story 3 - Move around the app (Priority: P2)

A signed-in person reaches the four things they will do daily from a persistent bar, and the occasional things from a separate menu. Each destination exists and is reachable, even where the content is a placeholder.

**Why this priority**: The shell is the frame every later feature drops into. Getting the split between daily and occasional destinations settled now prevents the same items appearing in two places later.

**Independent Test**: Visit every destination in both the daily bar and the occasional menu, confirming each is reachable and none appears in both.

**Acceptance Scenarios**:

1. **Given** a signed-in person, **When** they use the daily navigation, **Then** exactly four destinations are offered: today's log, statistics, capture, and profile.
2. **Given** a signed-in person, **When** they open the occasional menu, **Then** settings, goals, food database, export, help, and sign out are offered, and none of them also appears in the daily bar.
3. **Given** a signed-in person on any destination, **When** they navigate elsewhere and return, **Then** the destination is in a sensible state and no navigation dead end is reachable.
4. **Given** a person who is not signed in, **When** they attempt to reach any signed-in destination, **Then** they cannot, and no signed-in destination is momentarily visible.

---

### User Story 4 - Understand what went wrong (Priority: P2)

When something fails — no connectivity, a rejected input, an unavailable service — the person is told plainly, in terms they can act on, and can retry. Nothing fails silently.

**Why this priority**: This release establishes the failure vocabulary every later feature reuses. Retrofitting honest error handling after ten features exist is far more expensive, and the product's credibility depends on never appearing to succeed when it did not.

**Independent Test**: Put the device in airplane mode and exercise a read and a write. Confirm connectivity loss is visible, reads still render from what was already retrieved, and the write fails visibly with a retry.

**Acceptance Scenarios**:

1. **Given** a signed-in person, **When** connectivity is lost, **Then** an unobtrusive but persistent indication appears while any action that requires connectivity is reachable.
2. **Given** a person with no connectivity, **When** they attempt an action that changes data, **Then** it fails with a plainly worded, retryable message; it is never silently dropped, and nothing is shown as saved that was not.
3. **Given** a person with no connectivity, **When** they open a screen whose content was already retrieved, **Then** the previously retrieved content is displayed rather than an empty state or spinner.
4. **Given** any failure the app did not anticipate, **When** it occurs, **Then** the person sees a recoverable screen offering a way forward rather than a blank screen or a crash.
5. **Given** a person recovering their password, **When** they request a reset for any address, **Then** the confirmation wording is identical whether or not the address has an account.

---

### User Story 5 - View and edit a profile (Priority: P3)

A signed-in person opens their profile, sees their own details, changes their display name, and sees the change reflected.

**Why this priority**: The smallest real end-to-end slice in the release — read, change, persist, re-read. It is the worked example later features copy, which is its main value; the user-facing benefit alone would not justify P1 or P2.

**Independent Test**: Change the display name, force-quit, reopen, and confirm the new name persists.

**Acceptance Scenarios**:

1. **Given** a signed-in person, **When** they open their profile, **Then** their email address and display name are shown.
2. **Given** a signed-in person on their profile, **When** they change the display name to a valid value and save, **Then** the change is confirmed and still present after reopening the app.
3. **Given** a signed-in person on their profile, **When** they save an invalid display name, **Then** the reason is stated and the previous value is retained.

---

### Edge Cases

- A person opens a verification link that has already been used, or that has expired: they are told which, and offered a fresh one.
- A person opens a verification link while signed in as somebody else: the link's account is not silently swapped in.
- A person requests verification or password-reset email repeatedly: requests are rate-limited without leaking whether the address is registered.
- A Google account whose email address is *not* verified by the provider matches an existing email account: the accounts are **not** linked, since an unverified match would let someone claim another person's account.
- Connectivity returns mid-write after the write has already failed: the person's retry produces exactly one result, not two.
- The app is opened for the first time with no stored session at all: the person reaches sign-in without an error being shown.
- A person's long-lived session is used from a second device: the specified behaviour is that both remain usable, and both appear in nothing (no session management UI is in scope).
- The device clock is significantly wrong: session validity is judged by the server, not the device.

## Requirements *(mandatory)*

### Functional Requirements

**Accounts and identity**

- **FR-001**: Users MUST be able to create an account with an email address and a password.
- **FR-002**: System MUST enforce a stated minimum password strength and explain any rejection before the submission completes.
- **FR-003**: System MUST store passwords such that they cannot be recovered from stored data, only verified against.
- **FR-004**: Users MUST be able to create an account and sign in using a Google account.
- **FR-005**: System MUST link a Google sign-in to an existing email account only when the email address is asserted as verified by the identity provider, and MUST otherwise keep them separate.
- **FR-006**: System MUST send an email-address verification message on email/password registration, and MUST allow a fresh one to be requested.
- **FR-007**: System MUST NOT disclose, in any response or message, whether a given email address has an account.
- **FR-008**: Users MUST be able to request a password reset and set a new password from a single-use, time-limited link.

**Sessions**

- **FR-009**: System MUST keep a person signed in across app restarts and device restarts until they sign out or their long-lived session ends.
- **FR-010**: System MUST renew an expired short-lived session without user involvement.
- **FR-011**: System MUST renew the session exactly once when several simultaneous requests all discover the session has expired.
- **FR-012**: System MUST invalidate the previous long-lived session material each time it is exchanged, so that a captured copy cannot be reused.
- **FR-013**: System MUST store session material on the device using the operating system's protected credential storage, not general application storage.
- **FR-014**: System MUST resolve session state to one of exactly three outcomes on launch — restoring, signed in, signed out — and MUST NOT display a signed-out screen while restoring.
- **FR-015**: Users MUST be able to sign out, after which no session material remains on the device.

**Shell and navigation**

- **FR-016**: System MUST offer exactly four daily destinations: today's log, statistics, capture, and profile.
- **FR-017**: System MUST offer settings, goals, food database, export, help, and sign out as occasional destinations, and MUST NOT duplicate any destination between the daily and occasional groups.
- **FR-018**: System MUST make every signed-in destination unreachable to a person who is not signed in, with no transient visibility of signed-in content.
- **FR-019**: System MUST make the sign-in flow unreachable, including by back gesture, while a person is signed in.

**Failure behaviour**

- **FR-020**: System MUST display a persistent indication of lost connectivity wherever an action requiring connectivity is reachable.
- **FR-021**: System MUST render previously retrieved content when offline rather than an empty or loading state.
- **FR-022**: System MUST fail any data-changing action attempted without connectivity with an explicit, retryable message, and MUST NOT queue it, silently drop it, or display it as saved.
- **FR-023**: System MUST present a recoverable screen for unanticipated failures rather than a blank screen or termination.
- **FR-024**: System MUST return failures in a single consistent shape that the app can distinguish between, so that each failure gets specific rather than generic wording.

**Profile reference slice**

- **FR-025**: Users MUST be able to view their email address and display name.
- **FR-026**: Users MUST be able to change their display name, with the change persisting across restarts.

**Scope boundary**

- **FR-027**: This feature MUST NOT include any capability relating to food, meals, photograph capture, or nutrition values. Destinations for those exist as placeholders only.

### Key Entities

- **Person (account)**: someone who uses the app. Holds an email address, a verification state, an optional display name, and a creation time.
- **Identity**: a way one person proves who they are — an email-and-password credential, or an assertion from an external identity provider. A person may hold more than one; each is linked to exactly one person.
- **Session**: a person's established access on one device. Has a short-lived part used for ordinary requests and a long-lived part used only to renew it, the latter being replaced on every use.
- **Verification request**: a single-use, time-limited proof-of-ownership or password-reset token belonging to one person.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new person can complete account creation and reach the main shell in under 2 minutes, by either route, on a physical device.
- **SC-002**: A signed-in person who force-quits and reopens the app reaches their content without seeing a sign-in screen, in 100 out of 100 attempts.
- **SC-003**: No person is signed out as a side effect of session renewal — zero unexpected sign-outs across a test in which sessions expire while several screens are open.
- **SC-004**: Loss of connectivity becomes visible to the person within 2 seconds.
- **SC-005**: Every data-changing action attempted while offline produces a visible, retryable failure — zero silently dropped writes across the offline test suite.
- **SC-006**: On reopening the app, previously retrieved content is displayed before any network request completes.
- **SC-007**: Registering an already-registered address and registering a fresh one produce responses indistinguishable in wording and in timing to within a margin that does not reveal which occurred.
- **SC-008**: 95% of testers complete first sign-up unaided, with no step needing explanation.
- **SC-009**: A profile display-name change survives a force-quit and reopen in 100% of attempts.

## Assumptions

- **Email/password and Google are the only sign-in routes** in this release. Other providers are deferred; nothing in the design should prevent adding them.
- **Reasonable defaults chosen where the PRD is silent**: short-lived session validity of roughly 15 minutes and long-lived validity of roughly 30 days; a password rule of at least 12 characters with no composition requirement; verification and reset links valid for 24 hours and usable once.
- **Age gating is not part of this feature.** The 18+ requirement applies to planning features and is specified in `010-weight-planning`. This release collects no date of birth.
- **No session-management surface** — a person cannot list or revoke their other devices' sessions in this release.
- **No in-app purchase, subscription, or paid tier.**
- **English only**; no localisation in this release.
- **Analytics and crash reporting are out of scope** as a product capability; whatever is needed to satisfy SC-003 during testing is a test concern.
- **Deletion of an account is out of scope** for this release, and is a known gap to close before any public launch given data-protection expectations.
- **Dependency**: a staging environment reachable from a physical device, and a working outbound email path, must both exist before this feature can be demonstrated. Neither is in place today.
- **Known source gap**: PRD v1, which PRD v2 §1 declares still authoritative for several sections, is not present in this repository. Requirements here are derived from PRD v2 alone. If v1 constrains account or session behaviour differently, this spec must be reconciled with it.
