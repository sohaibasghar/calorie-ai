# Feature Specification: Meal Confirmation — Review and Correct an Estimate

**Feature Branch**: `006-meal-confirmation`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §1, §8; constitution IV, XV

## Overview

What the person sees after photographing a meal: the estimate, presented honestly as an estimate, with everything about it correctable in one gesture. This is where the product either earns trust or loses it.

Two things make this feature load-bearing. First, the constitution forbids showing a bare number that implies precision the product does not have — so confidence must be visible and correction must be one tap away, not buried. Second, every correction a person makes is evidence of where the estimate was wrong, and capturing that evidence is what allows accuracy to improve over time instead of plateauing.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See an honest estimate (Priority: P1)

A person's photographed meal resolves, and they see what was identified, how much of each, the resulting energy and macronutrients, and how confident the product is — with uncertainty visible rather than implied.

**Why this priority**: This is the payoff of the entire photo path, and the constitutional requirement that estimates never masquerade as exact values is satisfied or violated right here.

**Independent Test**: Review a resolved meal and confirm every item shows its identity, amount, values, and a visible confidence state, with no bare number presented as exact.

**Acceptance Scenarios**:

1. **Given** a resolved meal, **When** the person opens it, **Then** each identified item is listed with its food, its estimated amount, and its computed values.
2. **Given** a resolved meal, **When** it is displayed, **Then** a confidence state is visible for the meal and for each item, and no value is presented in a way that implies exactness.
3. **Given** an item flagged as needing attention, **When** the meal is displayed, **Then** that item is visually distinguished so the person's attention goes there first.
4. **Given** an item with no nutrition match, **When** the meal is displayed, **Then** it is shown as unidentified with no invented values, and the person is asked to identify it.
5. **Given** a resolved meal, **When** the person views the total, **Then** it is presented as an estimate with its uncertainty indicated, not as a precise figure.
6. **Given** a meal that found no food, **When** the person opens it, **Then** they are told plainly and offered the exact-value logging path rather than shown an empty estimate.
7. **Given** a meal that failed, **When** the person opens it, **Then** they are told why in plain terms and offered a retry and the exact-value path.

---

### User Story 2 - Correct the amount (Priority: P1)

A person sees that the estimated portion is wrong, adjusts it, and watches the values update immediately as they adjust.

**Why this priority**: Equal first priority. Portion is the largest source of error in single-photograph estimation, and it is the correction people will make most. If adjusting a portion is slow or awkward, corrections stop happening and the log becomes wrong rather than corrected.

**Independent Test**: Adjust an item's portion and confirm the item and meal values update immediately during the gesture, then match the authoritatively recomputed values after saving.

**Acceptance Scenarios**:

1. **Given** an item in a meal being reviewed, **When** the person adjusts its amount, **Then** the item's values and the meal total update immediately during the adjustment, without waiting for a round trip.
2. **Given** an adjusted amount, **When** the person saves, **Then** the values are recomputed authoritatively and the authoritative result is what is stored and shown afterwards.
3. **Given** a locally shown value that differs from the authoritative recomputation, **When** the save completes, **Then** the authoritative value prevails and is displayed.
4. **Given** an item, **When** the person states an exact weight instead of adjusting a relative amount, **Then** that weight is used.
5. **Given** an adjustment to zero, **When** the person applies it, **Then** removing the item is offered as the intended action.

---

### User Story 3 - Correct what the food is (Priority: P1)

A person sees a misidentified food, picks the right one from the offered alternatives or searches the catalog, and the values change accordingly.

**Why this priority**: Equal first priority with portion correction. A wrong food makes every number for that item wrong, and no amount of portion adjustment fixes it. Both corrections must be present for the estimate to be trustworthy.

**Independent Test**: Replace an identified food with a different one and confirm the values are recomputed from the new food's nutrition record.

**Acceptance Scenarios**:

1. **Given** a misidentified item, **When** the person opens its alternatives, **Then** the candidate foods produced during analysis are offered with their values.
2. **Given** an item whose correct food is not among the alternatives, **When** the person searches, **Then** they can pick any catalog food, including their own custom foods.
3. **Given** a replaced food, **When** the replacement is applied, **Then** the item's values are recomputed from the new food's nutrition record and the meal total updates.
4. **Given** an unidentified item, **When** the person identifies it, **Then** it becomes a normal item with computed values.
5. **Given** an item the photograph should not have included, **When** the person removes it, **Then** it is removed and the total updates.
6. **Given** a food in the meal that was not identified at all, **When** the person adds it, **Then** it joins the meal with values computed the same way as any exact entry.

---

### User Story 4 - Confirm and keep the meal (Priority: P1)

A person accepts the estimate, with or without corrections, and it becomes part of their day's log.

**Why this priority**: Equal first priority — without this the estimate never becomes data. It is the moment an estimate joins the same log as exact entries, and the point at which the distinction between them must be preserved rather than lost.

**Independent Test**: Confirm a corrected meal and verify it appears in the day's log with the corrected values and is marked as an estimated entry.

**Acceptance Scenarios**:

1. **Given** a reviewed meal, **When** the person confirms it, **Then** it becomes part of their day's log with the values as confirmed.
2. **Given** a confirmed meal, **When** it appears in the day's log, **Then** it is marked as an estimated entry, distinguishable from an exact one, even where the person corrected every item.
3. **Given** a reviewed meal, **When** the person assigns it to a meal grouping and a time, **Then** it is recorded against the correct day by that time.
4. **Given** a reviewed meal, **When** the person discards it, **Then** it does not enter the log and they are told what happened to the photograph.
5. **Given** a confirmation attempted without connectivity, **When** it is submitted, **Then** it fails visibly and retryably and the review state is not lost.
6. **Given** a confirmed meal, **When** the person later opens it from the day's log, **Then** they can correct it again.

---

### User Story 5 - Corrections become evidence (Priority: P2)

Every correction a person makes is recorded as a comparison between what was estimated and what was true, so accuracy can be measured and improved.

**Why this priority**: Invisible to the person, and the estimate is usable without it — but without it the product's accuracy cannot improve, which is the difference between a product that gets better and one frozen at its first version. P2 because it must not delay the correction interface it depends on.

**Independent Test**: Make corrections of each kind and confirm each produces a record pairing the original estimate with the corrected value and identifying which analysis produced the original.

**Acceptance Scenarios**:

1. **Given** any correction, **When** it is saved, **Then** a record pairs the original estimated value with the corrected value and names the analysis run that produced the original.
2. **Given** a correction, **When** it is recorded, **Then** the kind of correction is distinguished — wrong food, wrong amount, spurious item, missing item.
3. **Given** a meal confirmed with no corrections, **When** it is saved, **Then** that is itself recorded, since an accepted estimate is as informative as a corrected one.
4. **Given** correction records, **When** they are stored, **Then** they are attributable to the configuration and instruction versions that produced the estimate.

---

### Edge Cases

- A person corrects an item and then corrects it again before saving: only the final state is confirmed, and the correction record reflects the difference from the original estimate, not each intermediate step.
- A person leaves the review screen without confirming, then returns: their in-progress corrections are still there, because losing them means the meal gets abandoned.
- A person force-quits during review: the meal remains unconfirmed and openable; unsaved corrections may be lost, and this is stated rather than silently assumed.
- The estimate resolves while the person is looking at something else: they are told it is ready without being interrupted mid-task.
- A person confirms a meal whose photograph is no longer retrievable: confirmation still succeeds, since the values do not depend on the photograph remaining available.
- Every item is removed during review: confirming an empty meal is not permitted; discarding is offered instead.
- A person corrects an amount to something implausible: they are asked to confirm rather than blocked.
- A person opens a meal that another device already confirmed: the confirmed state is shown rather than a second review.
- An estimate the person accepts is in fact wrong and they never notice: unavoidable and undetectable here; it is why confidence display and the accuracy programme exist.
- The catalog food used in a correction is later edited: the confirmed entry keeps the values it was confirmed with.

## Requirements *(mandatory)*

### Functional Requirements

**Honest presentation**

- **FR-001**: System MUST display a visible confidence state for the meal and for every item.
- **FR-002**: System MUST NOT present any photograph-derived value in a form that implies exactness.
- **FR-003**: System MUST visually distinguish items marked as needing attention.
- **FR-004**: System MUST display an unmatched item as unidentified with no values, and MUST ask the person to identify it.
- **FR-005**: System MUST provide a correction path reachable in a single interaction from the displayed estimate.
- **FR-006**: System MUST present a no-food-found outcome and a failed outcome distinctly, each with a plain explanation and a route onward, including the exact-value logging path.

**Correcting**

- **FR-007**: Users MUST be able to adjust an item's amount and see values update immediately during the adjustment.
- **FR-008**: Users MUST be able to state an exact weight for an item as an alternative to relative adjustment.
- **FR-009**: Users MUST be able to replace an item's food from the alternatives produced by analysis, or from a catalog search including their own custom foods.
- **FR-010**: Users MUST be able to remove an item and to add a food that analysis missed.
- **FR-011**: System MUST recompute values authoritatively on save, and the authoritative result MUST prevail over any locally computed value and MUST be what is displayed afterwards.
- **FR-012**: System MUST offer removal rather than accepting an amount of zero.
- **FR-013**: System MUST ask for confirmation on an implausible corrected amount rather than rejecting it.
- **FR-014**: System MUST retain in-progress corrections when the person navigates away and returns without confirming.

**Confirming**

- **FR-015**: Users MUST be able to confirm a reviewed meal into their day's log, and to discard it without logging.
- **FR-016**: System MUST mark a confirmed meal as an estimated entry, and MUST retain that marker even when every item was corrected.
- **FR-017**: Users MUST be able to set the meal grouping and time, and System MUST assign the entry to the day implied by that local time.
- **FR-018**: Users MUST be able to reopen and correct a confirmed meal afterwards.
- **FR-019**: System MUST NOT permit confirming a meal with no items, and MUST offer discarding instead.
- **FR-020**: System MUST fail a confirmation attempted without connectivity explicitly and retryably, without losing the review state.
- **FR-021**: System MUST tell the person what happens to the photograph when a meal is discarded.

**Correction capture**

- **FR-022**: System MUST record, for every correction, the original estimated value, the corrected value, and the analysis run that produced the original.
- **FR-023**: System MUST distinguish correction kinds: wrong food, wrong amount, spurious item, missing item.
- **FR-024**: System MUST record a confirmation made without corrections as an accepted estimate.
- **FR-025**: System MUST make correction records attributable to the configuration and instruction versions that produced the estimate.
- **FR-026**: System MUST NOT expose correction records as a user-facing history in this feature.

**Copy**

- **FR-027**: System MUST NOT use language that praises restriction, celebrates a low total, or shames the person for what they logged.

### Key Entities

- **Meal under review**: a resolved meal in the state between analysis and confirmation, holding the original estimate and the person's in-progress corrections separately so the two can be compared.
- **Item correction**: one change a person made to one item — its kind, the original value, and the corrected value.
- **Confirmed meal**: the meal as it entered the day's log, holding final values, the estimated-source marker, its meal grouping, and its assigned day.
- **Correction record**: the durable pairing of estimate and truth for one item, attributed to the analysis run, configuration version, and instruction version that produced the estimate.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero screens display a photograph-derived value without a visible confidence state.
- **SC-002**: A person can reach a correction from the displayed estimate in exactly one interaction.
- **SC-003**: Adjusting a portion updates the displayed values with no perceptible delay throughout the gesture.
- **SC-004**: For 50 hand-checked corrections, the stored values equal the authoritative recomputation, and no locally computed value persists in storage.
- **SC-005**: 100% of confirmed photograph-derived meals are identifiable as estimated entries in the day's log, including those corrected in full.
- **SC-006**: Every correction produces a record attributable to its analysis run, configuration version, and instruction version — zero unattributable corrections.
- **SC-007**: At least 90% of testers, shown a resolved meal, correctly state that the numbers are estimates rather than measurements.
- **SC-008**: At least 90% of testers successfully correct a misidentified food unaided.
- **SC-009**: In-progress corrections survive navigating away and returning in 100% of attempts.
- **SC-010**: Median time from opening a resolved meal to confirming it is under 30 seconds.
- **SC-011**: A review of product copy finds zero instances of language rewarding restriction or shaming a logged intake.
- **SC-012**: Corrections are made on at most 30% of confirmed photograph-derived meals, measured once accuracy work is under way — the product target from PRD §1, tracked rather than gated here.

## Assumptions

- **Reasonable defaults chosen where the PRD is silent**: confidence is presented as three named states rather than a percentage, because a number invites false precision about the precision; portion adjustment offers a relative control with an exact-weight alternative; corrections are retained locally while unconfirmed.
- **Correction records are not user-visible.** They exist for accuracy measurement, consumed by `008-eval-harness`. A person's own edit history is out of scope, consistent with `003-daily-log`.
- **The estimate does not learn within this feature.** Corrections are captured, not applied to future estimates. Any such adaptation is a later, separate decision.
- **Notification when an estimate is ready is not required here.** Reconciling on return to the app is the mechanism of record, per `004-photo-upload`. If a notification is added it must remain an enhancement, never the only route.
- **Unsaved corrections may be lost on force-quit.** Persisting them across app termination is deliberately excluded as disproportionate; the meal itself is never lost, only the in-progress edits.
- **A confirmed estimated entry remains marked as estimated forever**, even if fully corrected, because a corrected estimate is still not a weighed measurement and the accuracy programme depends on the distinction holding.
- **Depends on** `005-analysis-pipeline` for estimates, `002-food-catalog` for correction search, `003-daily-log` for the log a confirmed meal enters, and `004-photo-upload` for the meals themselves.
