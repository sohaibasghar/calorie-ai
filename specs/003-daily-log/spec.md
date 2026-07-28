# Feature Specification: Daily Log — Today's View, Edit, and Delete

**Feature Branch**: `003-daily-log`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §8 (feature slicing), §1

## Overview

The screen a person opens every day: what they have eaten so far today, grouped by meal, totalled, with the ability to correct or remove anything. It turns the individual entries created by `002-food-catalog` into a day a person can reason about.

The single most consequential rule in this feature is which day an entry belongs to. A meal logged at 11pm belongs to that evening from the person's point of view, and getting this wrong silently corrupts every total in the product for anyone not living at the reference timezone.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See today at a glance (Priority: P1)

A person opens the app and immediately sees what they have eaten today, grouped by meal, with a running total for the day and progress against their target.

**Why this priority**: This is the app's home screen and the reason a person opens it. Entries that cannot be seen in context have no value.

**Independent Test**: Record several entries across different meals and confirm the day view groups and totals them correctly, checked by hand.

**Acceptance Scenarios**:

1. **Given** a person with entries recorded today, **When** they open the day view, **Then** entries appear grouped by meal in chronological meal order, each showing its food, amount, and energy.
2. **Given** a person with entries today, **When** the day view opens, **Then** a total for the day is shown, equal to the sum of its entries.
3. **Given** a person with a daily energy target, **When** the day view opens, **Then** their progress toward it is shown, along with how much remains.
4. **Given** a person who has exceeded their target, **When** the day view opens, **Then** the overage is stated factually, without language that praises or shames.
5. **Given** a person with no entries today, **When** they open the day view, **Then** an empty state invites them to log something rather than showing zeroes as if that were data.
6. **Given** a person who opens the app with no connectivity, **When** the day view loads, **Then** the most recently retrieved version of today is displayed rather than a spinner or an empty state.
7. **Given** a day containing an entry with unknown macronutrients, **When** totals are shown, **Then** the affected totals are marked incomplete rather than counting the unknown as zero.

---

### User Story 2 - Correct a mistake (Priority: P1)

A person realises they logged the wrong amount or the wrong food, opens the entry, changes it, and sees the day's totals update.

**Why this priority**: People mis-log constantly, and a log that cannot be corrected is abandoned once it is wrong. Equal priority with viewing, because viewing an uncorrectable wrong number is worse than not viewing it.

**Independent Test**: Change an entry's amount and confirm both the entry and the day total update to the recomputed value.

**Acceptance Scenarios**:

1. **Given** an entry in today's log, **When** the person changes its amount, **Then** the entry and every affected total update to the recomputed values.
2. **Given** an entry, **When** the person changes which meal it belongs to, **Then** it moves and both meals' totals update.
3. **Given** an entry, **When** the person changes its time, **Then** it is reordered, and if the new time falls on another day it moves to that day and both days' totals update.
4. **Given** an entry being edited, **When** the person cancels, **Then** nothing changes.
5. **Given** an edit attempted without connectivity, **When** it is submitted, **Then** it fails visibly and retryably, and the displayed entry remains at its last known saved state rather than showing the unsaved change as applied.
6. **Given** an edited entry, **When** it is viewed afterwards, **Then** it remains marked with the kind of source it came from — an exact entry stays an exact entry.

---

### User Story 3 - Remove an entry (Priority: P2)

A person deletes something they logged by mistake, or that they did not end up eating, and the day's totals reflect its removal.

**Why this priority**: Necessary for an accurate log, but less frequent than correcting an amount, and the day view is already useful without it.

**Independent Test**: Delete an entry and confirm it disappears and the day total decreases by exactly its contribution.

**Acceptance Scenarios**:

1. **Given** an entry, **When** the person deletes it, **Then** it is removed and the day's totals decrease by exactly its contribution.
2. **Given** a delete action, **When** it is triggered, **Then** the person can undo it immediately, or is asked to confirm first.
3. **Given** a delete attempted without connectivity, **When** it is submitted, **Then** it fails visibly and retryably and the entry remains present.

---

### User Story 4 - Look at another day (Priority: P2)

A person moves back to a previous day to see what they ate, or forward to a day they logged ahead, and can add or correct entries there.

**Why this priority**: People log late and review yesterday. Without it the log is write-only after midnight. It is P2 because today is where the daily habit lives.

**Independent Test**: Navigate to a previous day, add an entry to it, and confirm it lands on that day and not today.

**Acceptance Scenarios**:

1. **Given** a person on the day view, **When** they move to an adjacent day, **Then** that day's entries and totals are shown.
2. **Given** a person on a past day, **When** they record an entry, **Then** it is recorded against that day, not today.
3. **Given** a person on a past day, **When** they return to the app later, **Then** the view has returned to today rather than remaining on the past day.
4. **Given** a day before the person's account existed, **When** they navigate to it, **Then** it shows as empty rather than as an error.

---

### Edge Cases

- **A meal logged at 23:50 local time**: it belongs to that local day, and continues to belong to it regardless of where the person later travels.
- **A person travels across timezones mid-day**: entries already recorded keep the day they were recorded against; they do not silently migrate between days.
- **A person changes their device timezone**: past entries keep their assigned days; only newly recorded entries use the new timezone.
- **A day that crosses a daylight-saving transition**: the day's totals include exactly the entries assigned to it, with no entry counted twice or dropped.
- **The person's day boundary is not midnight** (for example, they consider 3am part of the previous evening): out of scope; midnight local is used, and this is a documented limitation.
- A person edits an entry to an amount of zero: rejected, with deletion offered as the intended action.
- Two devices edit the same entry: the later-arriving change is the one that stands, and the person sees the stored result rather than their local guess.
- A day contains many entries: the view remains responsive and no entry becomes unreachable.
- An entry's food was a custom food that has since been deleted: the entry still displays with the name and values it was recorded with.
- The daily target is not set: progress is omitted rather than shown against a zero or default target.

## Requirements *(mandatory)*

### Functional Requirements

**Viewing**

- **FR-001**: System MUST display a person's entries for a given day, grouped by meal.
- **FR-002**: System MUST display a total for each meal and for the day, equal to the sum of the entries within it.
- **FR-003**: System MUST display progress against the person's daily energy target when one is set, and MUST omit progress when none is set.
- **FR-004**: System MUST state an exceeded target factually, and MUST NOT use language that rewards restriction or shames the person.
- **FR-005**: System MUST distinguish an empty day from a day totalling zero.
- **FR-006**: System MUST mark a total as incomplete when any contributing entry has unknown components, and MUST NOT treat unknown as zero.
- **FR-007**: System MUST indicate, per entry, whether its values came from an exact or an estimated source.
- **FR-008**: System MUST render the most recently retrieved version of a day when connectivity is unavailable.

**The day an entry belongs to**

- **FR-009**: System MUST assign each entry to a calendar day determined by the person's local time at the moment of recording.
- **FR-010**: System MUST retain that assigned day for the life of the entry, regardless of later timezone changes by the person or the device.
- **FR-011**: System MUST group and total by the assigned day, and MUST NOT derive the day from a shared reference timezone at the time of viewing.

**Editing and deleting**

- **FR-012**: Users MUST be able to change an entry's amount, with all affected totals recomputed.
- **FR-013**: Users MUST be able to change which meal an entry belongs to.
- **FR-014**: Users MUST be able to change an entry's time, including onto another day, with both days' totals updated.
- **FR-015**: System MUST recompute values authoritatively on edit rather than accepting values supplied by the device.
- **FR-016**: System MUST preserve an entry's source marker across edits.
- **FR-017**: Users MUST be able to delete an entry, with either a confirmation beforehand or an undo immediately afterwards.
- **FR-018**: System MUST reject an edit to a non-positive amount and MUST offer deletion as the alternative.

**Navigation between days**

- **FR-019**: Users MUST be able to view any day at or after their account's creation, and MUST be able to move between adjacent days.
- **FR-020**: System MUST record an entry created while viewing a past day against that day.
- **FR-021**: System MUST return to today when the app is reopened.
- **FR-022**: System MUST show a day with no entries as empty rather than as an error, including days before the account existed.

**Failure behaviour**

- **FR-023**: System MUST fail any create, edit, or delete attempted without connectivity explicitly and retryably.
- **FR-024**: System MUST NOT display an unsaved change as saved, and MUST return the display to the last known saved state when a change fails.

### Key Entities

- **Day**: a person's local calendar date, and the unit every total in the product is bucketed by. Determined once when an entry is recorded and stored with it.
- **Meal**: a named grouping within a day — breakfast, lunch, dinner, snack — used for organisation and per-meal totals.
- **Log entry**: as defined in `002-food-catalog`, extended here with the meal it belongs to, its assigned day, and its position in time.
- **Daily total**: the aggregate energy and macronutrients for a person's day, including a completeness marker when any contributing entry has unknown components.
- **Daily target**: the person's intended energy for a day, used only for display of progress in this feature. Its derivation belongs to `010-weight-planning`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For 100 entries recorded across a range of local times and timezones — including 23:50 local and either side of a daylight-saving transition — every entry is counted in exactly one day, and that day matches the person's local date at recording. Zero misassignments.
- **SC-002**: For 50 hand-checked days, the displayed day total equals the sum of its entries.
- **SC-003**: The day view displays content within 1 second of opening the app, using previously retrieved data where the network has not yet responded.
- **SC-004**: A person can correct a logged amount in under 15 seconds.
- **SC-005**: Every failed create, edit, or delete leaves the displayed data equal to the stored data — zero cases where an unsaved change remains visible as though saved.
- **SC-006**: Zero entries change their assigned day as a result of a timezone change.
- **SC-007**: Editing an entry preserves its source marker in 100% of cases.
- **SC-008**: A day with 50 entries scrolls without perceptible stutter and leaves no entry unreachable.
- **SC-009**: 90% of testers correctly identify, from the day view alone, which of their entries were exact and which were estimated.

## Assumptions

- **Meals are a fixed set**: breakfast, lunch, dinner, and snack. Custom or user-renamed meals are out of scope.
- **The day boundary is local midnight.** A configurable boundary for people who treat late-night eating as the previous day is a known limitation, deliberately excluded.
- **Timezone is taken from the device** at the moment of recording. There is no separate profile timezone setting.
- **Future days are permitted** to a small extent so a person can log a planned meal, but the product does not treat them specially.
- **Editing history is not retained.** An edit overwrites; there is no per-entry audit trail. This is separate from the correction capture in `006-meal-confirmation`, which records estimate corrections for accuracy measurement rather than for user-visible history.
- **Reasonable defaults chosen where the PRD is silent**: no limit on entries per day; deletion offers a brief undo rather than a confirmation dialogue, as it interrupts less.
- **No streaks or habit mechanics in this feature.** Where they are added, the constitution requires they reward logging consistency and never low intake.
- **Depends on** `001-foundation` for accounts and failure behaviour, and on `002-food-catalog` for the entries this feature displays. It has no dependency on photo estimation and must work fully without it.
