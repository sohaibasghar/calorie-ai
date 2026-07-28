# Feature Specification: Foundation — Account Access and App Shell

**Feature Branch**: `001-foundation`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §7 (M0 — Starter Kit Scope), §5 (navigation), §1

## Overview

The first release a person can install and sign into. It delivers no nutrition value on purpose: it exists so that every later feature is built on a working account, a stable navigation shell, and honest failure behaviour.

Because it ships nothing a user values, its scope boundary is the point. Anything about food, meals, photographs, or nutrition belongs to a later feature and is explicitly excluded here.

## Clarifications

### Session 2026-07-28

- Q: What can an unverified email account do? → A: Email verification is not needed — the flow is removed entirely
- Q: What happens when someone uses both sign-in routes with the same address? → A: Refuse the second route — no linking ever; direct them to the route they registered with
- Q: Should registration reveal that an address already has an account? → A: Yes on sign-up; non-disclosure stays strict on password reset, with rate limiting required
- Q: Is there an accessibility baseline for M0? → A: No — no accessibility requirement in this release
- Q: Does account deletion belong in M0? → A: No — out of M0, revisit before public launch

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account and get in (Priority: P1)

A new person installs the app, creates an account with either an email address and password or their Google account, and arrives at the main app shell immediately.

**Why this priority**: Nothing else in the product is reachable without an account. This is the single story that, on its own, proves the release works end to end.

**Independent Test**: On a physical device against the staging environment, complete sign-up by both routes and confirm arrival at the main shell. Delivers a usable account.

**Acceptance Scenarios**:

1. **Given** a person with no account, **When** they submit a valid email address and an acceptable password, **Then** an account is created and they arrive at the main shell immediately, with no verification step of any kind.
2. **Given** a person with no account, **When** they choose to continue with their Google account and approve the request, **Then** an account is created and they arrive at the main shell.
3. **Given** a person who registered with an email address and password, **When** they later continue with a Google account bearing that same address, **Then** they are refused and told to sign in with their password; no second account is created and they are not placed in an empty one.
4. **Given** an email address that already has an account, **When** someone attempts to register it again, **Then** they are told plainly that it is already registered and are offered sign-in and password reset as the way forward.
5. **Given** a password that fails the strength rule, **When** the person submits it, **Then** the specific reason is stated before submission completes.
6. **Given** an email address a person mistyped at registration, **When** they later need to recover their password, **Then** the reset message goes to the mistyped address and they cannot recover the account — the account is unrecoverable, and this is an accepted consequence of not verifying addresses.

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

### User Story 6 - Choose a light or dark appearance (Priority: P3)

A person opens settings, chooses light, dark, or follow-my-device, and the app changes immediately. It stays that way next time they open the app, and it never flashes the wrong appearance while launching.

**Why this priority**: The appearance a person chooses is theirs, and a food log gets opened late at night when a bright screen is genuinely unpleasant. It is P3 because the shell functions in a single appearance — but the *token architecture* behind it is not optional and not P3: every component built in this release consumes it, so it must exist before the component set, or all of it gets rebuilt.

**Independent Test**: Switch to dark, force-quit, reopen, and confirm the app is still dark with no light frame visible at launch. Then set follow-my-device and change the device setting.

**Acceptance Scenarios**:

1. **Given** a person on settings, **When** they choose dark, **Then** every visible surface, text, border, and icon changes to the dark appearance immediately, with no restart and nothing left illegible.
2. **Given** a person who has chosen an appearance, **When** they force-quit and reopen the app, **Then** their choice is still in effect and no frame is drawn in the other appearance.
3. **Given** a person on settings, **When** they choose follow-my-device, **Then** the app matches the device setting immediately.
4. **Given** a person set to follow-my-device, **When** they change the device appearance while the app is open, **Then** the app follows without a restart.
5. **Given** a person who has explicitly chosen light or dark, **When** the device appearance changes, **Then** the app keeps their explicit choice and does not override it.
6. **Given** a first-time person who has chosen nothing, **When** they open the app, **Then** it follows the device setting.
7. **Given** any screen in the app, **When** it is viewed in either appearance, **Then** text remains legible against its background and no element becomes invisible.

---

### Edge Cases

- A person opens a password-reset link that has already been used, or that has expired: they are told which, and offered a fresh one.
- A person requests password-reset email repeatedly: requests are rate-limited, and the limit behaves identically for a registered and an unregistered address so that the limit itself is not a disclosure channel.
- Somebody probes the sign-up path with a list of addresses to learn which are registered: sign-up discloses this by design, and rate limiting per origin is the only mitigation. Accepted deliberately.
- A person registers with an email address they do not own, deliberately or by typo: nothing prevents it, since addresses are not verified. The consequence is borne by that account only — it cannot receive a password reset, and it blocks Google sign-in for the true owner of that address (see below).
- **A Google account whose address already has a password account**: the Google sign-in is refused and the person is directed to their password. Identities are never linked.
- **The address-squatting consequence of refusing rather than linking**: because addresses are unverified, somebody can register an address they do not own and thereby permanently block the true owner from using Google sign-in with it. The true owner's recourse is a password reset, which reaches them and not the squatter, letting them take over the account. This is an accepted consequence of combining unverified addresses with refusal-instead-of-linking.
- A person who signed up with Google forgets and attempts password registration with the same address: this is the reverse direction, and its handling is constrained by the non-disclosure rule rather than by the refusal rule.
- A Google account whose email address is *not* asserted as verified by the provider: it is treated as unproven, so it grants no knowledge about existing accounts.
- Connectivity returns mid-write after the write has already failed: the person's retry produces exactly one result, not two.
- The app is opened for the first time with no stored session at all: the person reaches sign-in without an error being shown.
- A person's long-lived session is used from a second device: the specified behaviour is that both remain usable, and both appear in nothing (no session management UI is in scope).
- The device clock is significantly wrong: session validity is judged by the server, not the device.
- **The app is launched with no stored appearance choice**: it follows the device, and this is indistinguishable to the person from having chosen follow-my-device.
- **The device is set to an appearance the app cannot determine**: the app falls back to light rather than failing or showing an unstyled screen.
- **A person signs out**: their appearance choice survives, because it belongs to the device rather than to the account.
- **A person signs in on a second device**: their appearance choice does not follow them. Appearance is a per-device preference, matching how the device's own setting behaves.
- **The appearance changes while a sheet, toast, or error screen is open**: those surfaces change too, rather than remaining in the previous appearance until dismissed.

## Requirements *(mandatory)*

### Functional Requirements

**Accounts and identity**

- **FR-001**: Users MUST be able to create an account with an email address and a password.
- **FR-002**: System MUST enforce a stated minimum password strength and explain any rejection before the submission completes.
- **FR-003**: System MUST store passwords such that they cannot be recovered from stored data, only verified against.
- **FR-004**: Users MUST be able to create an account and sign in using a Google account.
- **FR-005**: System MUST NOT verify email addresses. There is no verification message, no verification link, and no verified state on an account.
- **FR-006**: System MUST grant a newly registered person immediate and complete access, with no step gating use of the app.
- **FR-007**: System MUST NOT link identities. Each person holds exactly one identity for the life of the account, and there is no route by which a second is attached.
- **FR-008**: System MUST refuse a Google sign-in whose email address already belongs to an email/password account, and MUST direct the person to sign in with their password instead. It MUST NOT create a second account for that address and MUST NOT silently place the person in an empty one.
- **FR-009**: System MUST tell a person attempting to register an already-registered address that it is already registered, and MUST offer sign-in and password reset as the way forward.
- **FR-010**: System MUST NOT disclose whether an address has an account on the password-reset path. The response to a reset request MUST be identical in wording, and indistinguishable in timing, whether or not the address is registered.
- **FR-011**: Users MUST be able to request a password reset and set a new password from a single-use, time-limited link sent to the address on the account.

**Sessions**

- **FR-012**: System MUST keep a person signed in across app restarts and device restarts until they sign out or their long-lived session ends.
- **FR-013**: System MUST renew an expired short-lived session without user involvement.
- **FR-014**: System MUST renew the session exactly once when several simultaneous requests all discover the session has expired.
- **FR-015**: System MUST invalidate the previous long-lived session material each time it is exchanged, so that a captured copy cannot be reused.
- **FR-016**: System MUST store session material on the device using the operating system's protected credential storage, not general application storage.
- **FR-017**: System MUST resolve session state to one of exactly three outcomes on launch — restoring, signed in, signed out — and MUST NOT display a signed-out screen while restoring.
- **FR-018**: Users MUST be able to sign out, after which no session material remains on the device.

**Shell and navigation**

- **FR-019**: System MUST offer exactly four daily destinations: today's log, statistics, capture, and profile.
- **FR-020**: System MUST offer settings, goals, food database, export, help, and sign out as occasional destinations, and MUST NOT duplicate any destination between the daily and occasional groups.
- **FR-021**: System MUST make every signed-in destination unreachable to a person who is not signed in, with no transient visibility of signed-in content.
- **FR-022**: System MUST make the sign-in flow unreachable, including by back gesture, while a person is signed in.

**Failure behaviour**

- **FR-023**: System MUST display a persistent indication of lost connectivity wherever an action requiring connectivity is reachable.
- **FR-024**: System MUST render previously retrieved content when offline rather than an empty or loading state.
- **FR-025**: System MUST fail any data-changing action attempted without connectivity with an explicit, retryable message, and MUST NOT queue it, silently drop it, or display it as saved.
- **FR-026**: System MUST present a recoverable screen for unanticipated failures rather than a blank screen or termination.
- **FR-027**: System MUST return failures in a single consistent shape that the app can distinguish between, so that each failure gets specific rather than generic wording.

**Profile reference slice**

- **FR-028**: Users MUST be able to view their email address and display name.
- **FR-029**: Users MUST be able to change their display name, with the change persisting across restarts.

**Theme and appearance**

- **FR-030**: System MUST support a light appearance and a dark appearance, and MUST render every screen and component correctly in both.
- **FR-031**: Users MUST be able to choose light, dark, or follow-the-device, and System MUST default to follow-the-device.
- **FR-032**: System MUST persist the choice on the device and apply it on the next launch without the person choosing again.
- **FR-033**: System MUST apply the stored appearance before the first screen is drawn, so no frame is rendered in the wrong appearance.
- **FR-034**: System MUST follow a change to the device appearance setting, while it is set to follow-the-device, without needing a restart.

**Abuse protection**

- **FR-035**: System MUST rate-limit registration, sign-in, and password-reset requests, per address and per origin, and MUST NOT let the limiting itself reveal whether an address is registered.
- **FR-036**: System MUST apply the reset-path rate limit identically to registered and unregistered addresses, so that the limit is not a channel for discovering which is which.

**Scope boundary**

- **FR-037**: This feature MUST NOT include any capability relating to food, meals, photograph capture, or nutrition values. Destinations for those exist as placeholders only.

### Key Entities

- **Person (account)**: someone who uses the app. Holds an email address, an optional display name, and a creation time. There is no verified state, because addresses are not verified.
- **Identity**: how one person proves who they are — either an email-and-password credential or an assertion from an external identity provider. **A person holds exactly one, permanently.** There is no linking, so the route used at registration is the only route that account can ever be reached by.
- **Session**: a person's established access on one device. Has a short-lived part used for ordinary requests and a long-lived part used only to renew it, the latter being replaced on every use.
- **Password reset request**: a single-use, time-limited token allowing one person to set a new password, sent to the address on the account.
- **Appearance preference**: one of light, dark, or follow-the-device. Belongs to the device, not the account, and survives sign-out. Its default is follow-the-device.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new person can complete account creation and reach the main shell in under 2 minutes, by either route, on a physical device.
- **SC-002**: A signed-in person who force-quits and reopens the app reaches their content without seeing a sign-in screen, in 100 out of 100 attempts.
- **SC-003**: No person is signed out as a side effect of session renewal — zero unexpected sign-outs across a test in which sessions expire while several screens are open.
- **SC-004**: Loss of connectivity becomes visible to the person within 2 seconds.
- **SC-005**: Every data-changing action attempted while offline produces a visible, retryable failure — zero silently dropped writes across the offline test suite.
- **SC-006**: On reopening the app, previously retrieved content is displayed before any network request completes.
- **SC-007**: Password-reset requests for a registered and an unregistered address produce responses identical in wording and indistinguishable in timing to within a margin that does not reveal which occurred. Registration is deliberately excluded from this criterion.
- **SC-008**: Registration, sign-in, and password-reset requests are rate-limited, demonstrated by exceeding each limit and observing refusal; the reset-path limit behaves identically for registered and unregistered addresses.
- **SC-009**: 95% of testers complete first sign-up unaided, with no step needing explanation.
- **SC-010**: A profile display-name change survives a force-quit and reopen in 100% of attempts.
- **SC-011**: Zero people are placed in a second, empty account by using a sign-in route other than the one they registered with. Every such attempt is refused with a message naming the route to use instead.
- **SC-012**: At least 90% of testers who deliberately pick the wrong sign-in route understand from the message alone what to do next, without support.
- **SC-013**: Every screen and component in this release renders correctly in both appearances, verified screen by screen — zero surfaces with unreadable text, invisible elements, or colours that fail to change.
- **SC-014**: An appearance choice survives a force-quit and reopen in 100% of attempts, with zero frames drawn in the other appearance at launch.
- **SC-015**: With follow-my-device set, a device appearance change is reflected without a restart in 100% of attempts; with an explicit choice set, a device change overrides it in zero attempts.
- **SC-016**: Text-to-background contrast meets the standard readability ratio in both appearances for every text style in the token set.

## Assumptions

- **Email/password and Google are the only sign-in routes** in this release. Other providers are deferred; nothing in the design should prevent adding them.
- **Reasonable defaults chosen where the PRD is silent**: short-lived session validity of roughly 15 minutes and long-lived validity of roughly 30 days; a password rule of at least 12 characters with no composition requirement; password-reset links valid for 24 hours and usable once.
- **Email addresses are not verified, by decision** (Clarifications, 2026-07-28). Accepted consequences: an address can be registered by somebody who does not own it, and a mistyped address makes that account permanently unrecoverable since password reset is the only recovery route. **This diverges from PRD §7, which lists an email verification flow in M0 scope — the PRD needs updating to match.**
- **Sign-up discloses whether an address is registered, by decision** (Clarifications, 2026-07-28). With immediate access and no verification step, a successful and a blocked sign-up are inherently distinguishable, so non-disclosure on that path was unenforceable rather than merely inconvenient. Non-disclosure is kept strict on password reset, where it is genuinely achievable. Rate limiting is the mitigation and is a requirement rather than a footnote.
- **Identities are never linked, by decision** (Clarifications, 2026-07-28). One person, one identity, chosen at registration and permanent. A person must remember which route they signed up with; the app tells them when they pick the wrong one. Accepted consequence: because addresses are unverified, registering an address you do not own permanently blocks its true owner from Google sign-in, with password reset as their only recourse.
- **Age gating is not part of this feature.** The 18+ requirement applies to planning features and is specified in `010-weight-planning`. This release collects no date of birth.
- **No session-management surface** — a person cannot list or revoke their other devices' sessions in this release.
- **No in-app purchase, subscription, or paid tier.**
- **English only**; no localisation in this release.
- **No accessibility requirement, by decision** (Clarifications, 2026-07-28). This release sets no baseline for screen-reader labels, OS text scaling, contrast ratios, hit-target sizes, or non-colour state indication, including on the offline banner and error states this feature introduces. Two consequences worth recording: the shared component set built here is inherited by every screen in features 002–010, so adding a baseline later means revisiting all of them rather than the components alone; and app-store accessibility expectations and accessibility legislation in some jurisdictions may make this a launch-blocking gap rather than a deferred nicety. Revisit before any public release.
- **Analytics and crash reporting are out of scope** as a product capability; whatever is needed to satisfy SC-003 during testing is a test concern.
- **Account deletion is out of M0, by decision** (Clarifications, 2026-07-28), and is reaffirmed rather than merely unaddressed. There is no way for a person to delete their account or erase their data in this release. Three consequences are accepted: data-protection expectations are not met, so this is a launch-blocking gap rather than a deferred feature; with no address verification, deletion is the only mechanism that would release a squatted address, so squatted addresses stay blocked indefinitely; and the erasure path will need writing across every feature that adds data to the person record — custom foods (`002`), log entries (`003`), photographs (`004`), weight history (`009`) — instead of across the three record types that exist today. The related question of photograph retention and deletion is flagged in `004-photo-upload` and is the same decision in another place.
- **Dependency**: a staging environment reachable from a physical device, and a working outbound email path, must both exist before this feature can be demonstrated. Neither is in place today.
- **Known source gap**: PRD v1, which PRD v2 §1 declares still authoritative for several sections, is not present in this repository. Requirements here are derived from PRD v2 alone. If v1 constrains account or session behaviour differently, this spec must be reconciled with it.
