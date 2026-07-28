# Feature Specification: Photo Capture and Upload

**Feature Branch**: `004-photo-upload`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §8 (feature slicing), §1, constitution XI and XV

## Overview

Getting a photograph of a meal from the person's camera to the place it can be analysed, and creating the meal record that the analysis will later attach to. This feature produces **no nutrition estimate** — it stops at a stored photograph and a meal awaiting analysis.

It is separated from analysis deliberately: a failing or slow analysis provider must not block capture work, and capture failures must be diagnosable without involving any estimation logic.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Photograph a meal (Priority: P1)

A person opens capture, frames their meal, takes a photograph, and the app confirms it has been received and that analysis is under way.

**Why this priority**: The entire photo path starts here. Until a photograph reliably reaches the server, nothing downstream can be built or measured.

**Independent Test**: Take a photograph and confirm a meal record exists awaiting analysis with the photograph retrievable. Delivers a verifiable capture path with no estimation involved.

**Acceptance Scenarios**:

1. **Given** a person on the capture destination, **When** they open it for the first time, **Then** camera permission is requested with an explanation of why it is needed.
2. **Given** camera permission granted, **When** the person takes a photograph, **Then** they see it captured and are told it is being sent.
3. **Given** a captured photograph, **When** it has been received, **Then** a meal record exists for the person marked as awaiting analysis, and the person is returned to a screen that shows its pending state.
4. **Given** a captured photograph, **When** the person retakes it before sending, **Then** the discarded photograph is not sent or stored.
5. **Given** a person who declines camera permission, **When** they are on capture, **Then** they are told what they cannot do and offered the exact-value logging path instead.
6. **Given** a person who declined permission previously, **When** they return, **Then** they are offered a route to the system settings rather than a repeated in-app prompt that cannot succeed.

---

### User Story 2 - Choose an existing photograph (Priority: P2)

A person picks a photograph already in their library rather than taking a new one.

**Why this priority**: Covers meals photographed before opening the app, which is common — people eat first and log afterwards. P2 because live capture is the primary flow and this reuses everything it establishes.

**Independent Test**: Select a library photograph and confirm the same meal-awaiting-analysis record results as from live capture.

**Acceptance Scenarios**:

1. **Given** a person on capture, **When** they choose to select from their library, **Then** library permission is requested with an explanation, and they can pick one photograph.
2. **Given** a selected photograph, **When** it is sent, **Then** the result is indistinguishable from a live capture except that the meal records where the photograph came from.
3. **Given** a selected file that is not a photograph, or is corrupt, **When** it is sent, **Then** it is rejected with a plain explanation and nothing is stored.

---

### User Story 3 - Survive a bad connection (Priority: P1)

A person photographs a meal on a weak connection. The upload either completes, or fails in a way they can see and retry — never silently, and never leaving a meal stuck forever.

**Why this priority**: Equal first priority with capture itself. Photographs are large, meals are eaten in restaurants and basements, and an upload path that fails invisibly produces meals that never resolve. The constitution requires every pending state to have a timeout to a retryable state.

**Independent Test**: Throttle or interrupt the connection mid-upload and confirm the person sees a retryable failure and no meal is left permanently pending.

**Acceptance Scenarios**:

1. **Given** an upload in progress, **When** it is interrupted, **Then** the person is told it failed and offered a retry that does not require retaking the photograph.
2. **Given** a person with no connectivity, **When** they take a photograph, **Then** they are told it cannot be sent now and it fails explicitly; it is not queued for later.
3. **Given** an upload that has been pending beyond a defined limit, **When** that limit passes, **Then** the meal moves to a failed state that offers a retry, rather than remaining pending indefinitely.
4. **Given** a person who retries an upload, **When** it succeeds, **Then** exactly one meal record exists, not one per attempt.
5. **Given** a person who leaves the capture screen while an upload is in progress, **When** they navigate away or background the app, **Then** the upload's outcome is still reflected when they return.

---

### User Story 4 - Know what is pending (Priority: P2)

A person who has photographed a meal can see that it is being worked on, from anywhere in the app, and is never left looking at a spinner with no end.

**Why this priority**: Analysis takes several seconds and people navigate away immediately. Without a visible pending state the person cannot tell whether anything happened. P2 because the capture path is demonstrable without it, but it is required before analysis ships.

**Independent Test**: Photograph a meal, navigate away, force-quit, reopen, and confirm the pending meal is still shown as pending and eventually resolves or fails.

**Acceptance Scenarios**:

1. **Given** a meal awaiting analysis, **When** the person navigates elsewhere in the app, **Then** its pending state remains visible.
2. **Given** a meal awaiting analysis, **When** the person force-quits and reopens the app, **Then** the meal is still shown as pending and its current state is re-established from the server.
3. **Given** a meal that has been pending past its limit, **When** the person views it, **Then** it is presented as failed with a retry, never as an indefinite spinner.

---

### Edge Cases

- The photograph is very large or in an unusual format: it is reduced to a size suitable for transfer before sending, and unsupported formats are rejected with an explanation.
- The photograph contains no food at all: this feature does not judge content; it stores and creates the meal, and the consequence is handled by analysis.
- The device runs out of storage while preparing the photograph: the failure is reported plainly and no partial meal record is created.
- The app is terminated by the operating system mid-upload: on reopening, the meal is either present as pending, or absent entirely — never present in a half-created state.
- The same photograph is sent twice: two meals result, because the person may genuinely have eaten the same thing twice; nothing deduplicates silently.
- A person photographs several meals in quick succession: each becomes its own meal record and each pending state is tracked separately.
- Permission is revoked in system settings while the app is open: the next capture attempt reports it rather than failing obscurely.
- The person is signed out during an upload: the upload does not complete against another person's account.

## Requirements *(mandatory)*

### Functional Requirements

**Capture**

- **FR-001**: Users MUST be able to photograph a meal from within the app.
- **FR-002**: System MUST request camera permission with a stated reason before first use, and MUST handle refusal without breaking.
- **FR-003**: System MUST offer the exact-value logging path as the alternative whenever camera access is unavailable.
- **FR-004**: System MUST direct a person who has previously refused permission to the system settings rather than re-prompting in a way that cannot succeed.
- **FR-005**: Users MUST be able to review and retake a photograph before it is sent, and a discarded photograph MUST NOT be stored or sent.
- **FR-006**: Users MUST be able to select an existing photograph from their library, subject to the same permission handling.
- **FR-007**: System MUST reduce a photograph to a size adequate for analysis before sending it, and MUST reject formats it cannot handle with a plain explanation.

**Upload and meal creation**

- **FR-008**: System MUST create exactly one meal record per photograph accepted, marked as awaiting analysis.
- **FR-009**: System MUST record whether the photograph came from live capture or an existing library image.
- **FR-010**: System MUST ensure a retried upload results in exactly one meal record, not one per attempt.
- **FR-011**: System MUST authorise the photograph's destination server-side and MUST NOT rely on the device to nominate where it is stored.
- **FR-012**: System MUST accept a reference to a stored photograph that is scoped to the authenticated person, and MUST NOT accept an arbitrary location supplied by the device.
- **FR-013**: System MUST NOT include any credential for the storage service in the app.
- **FR-014**: System MUST associate each meal with exactly one person and MUST make it unreachable by anybody else.

**Pending state and failure**

- **FR-015**: System MUST make a meal's pending state visible from anywhere in the app, not only on the screen where it was created.
- **FR-016**: System MUST persist pending state on the device so that it survives navigation, backgrounding, and app restart.
- **FR-017**: System MUST re-establish the true state of every pending meal from the server when the app is reopened.
- **FR-018**: System MUST move any meal pending beyond a defined limit to a failed state offering a retry, and MUST NOT leave any pending state without an end.
- **FR-019**: System MUST report an interrupted upload as failed and retryable without requiring the photograph to be retaken.
- **FR-020**: System MUST fail a capture attempted without connectivity explicitly, and MUST NOT queue it for later transmission.

**Scope boundary**

- **FR-021**: This feature MUST NOT produce, display, or store any nutrition estimate. A meal created here holds a photograph and a pending state only.

### Key Entities

- **Meal**: a single eating occasion a person has photographed. Holds its owner, the day and time it is assigned to, a reference to its photograph, where the photograph came from, and its current state — awaiting analysis, analysed, or failed.
- **Photograph**: the stored image belonging to one meal, reachable only by its owner.
- **Pending analysis**: the app's own record that a meal is awaiting a result, held on the device so it survives restarts, with the time it started so a limit can be enforced.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person can go from opening capture to a confirmed pending meal in under 10 seconds on a normal connection.
- **SC-002**: Across 100 uploads on a normal connection, at least 99 succeed and create exactly one meal each.
- **SC-003**: Across 50 deliberately interrupted uploads, every one produces a visible retryable failure and zero produce a permanently pending meal.
- **SC-004**: Zero meal records exist in a half-created state after 50 forced app terminations mid-upload.
- **SC-005**: Every pending meal reaches a terminal state — analysed or failed — within its defined limit. Zero indefinite pending states.
- **SC-006**: A pending meal remains visible as pending across navigation, backgrounding, and force-quit in 100% of attempts.
- **SC-007**: Zero photographs are retrievable by a person other than their owner.
- **SC-008**: No storage-service credential is present in the distributed app, verified by inspecting the built artefact.
- **SC-009**: A photograph reduced for transfer remains sufficient for analysis, confirmed by comparing analysis outcomes on reduced and original images across a sample.
- **SC-010**: 95% of testers who decline camera permission successfully find the exact-value logging path unaided.

## Assumptions

- **Reasonable defaults chosen where the PRD is silent**: photographs are reduced to a longest edge of roughly 1024 pixels before sending; a pending meal times out after 2 minutes; one photograph per meal.
- **One photograph per meal.** Multiple angles would improve estimation but are excluded; the estimate quality target is set against single-photo input.
- **No depth or volume capture.** PRD §9 open question 6 defers it past this milestone, and it requires platform-specific work this feature does not include.
- **No on-device analysis.** Everything about interpreting the photograph happens server-side, in `005-analysis-pipeline`.
- **Photographs are retained** so that a person can review a past meal and so that corrections can be studied for accuracy. Retention period, and the person's ability to delete a photograph, are **not specified here and are a known gap** — both matter for data-protection compliance and should be settled before public launch.
- **Notification of completion is not part of this feature.** Reconciling pending meals when the app is reopened is the mechanism this feature provides and relies on; any push or live update is an enhancement layered later and must never be the only delivery route.
- **Offline capture is deliberately unsupported**, consistent with the PRD's cut of offline sync. A person in a restaurant with no signal cannot log by photograph, which is a real product limitation and worth measuring.
- **Depends on** `001-foundation` for accounts and failure behaviour. It does not depend on `005-analysis-pipeline`, and must be demonstrable before analysis exists — a pending meal that never resolves is the expected outcome until then.
