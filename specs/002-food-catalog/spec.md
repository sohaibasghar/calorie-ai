# Feature Specification: Food Catalog — Search and Exact-Value Entry

**Feature Branch**: `002-food-catalog`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §8 (feature slicing), §1 (exact-value logging ships first)

## Overview

The searchable catalog of foods with known nutrition values, and the ability to record an exact amount of one. With barcode scanning cut from the product, **this is the only path in the app that produces an exact, trustworthy number**, and everything the photo estimate is later measured against.

That makes search quality and amount entry the trust foundation of the whole product rather than a supporting utility. If a person cannot find "chicken thigh, grilled" in three seconds, they will not log it, and the app fails regardless of how good the photo estimate becomes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find a food by name (Priority: P1)

A person types part of a food's name and sees a short, ranked list of matches with enough detail to tell them apart, fast enough that they keep typing rather than waiting.

**Why this priority**: Without search there is no exact-value path, and without an exact-value path the product has nothing trustworthy to ship before photo estimation. This is the release's reason to exist.

**Independent Test**: Search for twenty common foods and confirm the intended item appears in the top five results for each. Delivers a usable food lookup even with no logging attached.

**Acceptance Scenarios**:

1. **Given** a person on the search screen, **When** they type at least two characters, **Then** matching foods appear without them submitting anything.
2. **Given** a person typing, **When** results are still being retrieved, **Then** the previous results or a loading indication is shown, and results never appear out of order with what was typed last.
3. **Given** a search with many matches, **When** results are shown, **Then** each result carries enough detail — name, a qualifier such as preparation or brand, and energy per reference amount — to be distinguished from its neighbours.
4. **Given** a search with no matches, **When** results return empty, **Then** the person is told plainly and offered the option to record the food themselves.
5. **Given** a person who has logged foods before, **When** they open search with an empty query, **Then** their recently and frequently used foods are offered, so the common case needs no typing at all.
6. **Given** a misspelled query, **When** it differs from a catalog name by a small margin, **Then** the intended food is still returned.

---

### User Story 2 - Record an exact amount (Priority: P1)

A person picks a food, states how much of it they had — by weight, or by a named portion such as "1 medium" or "1 cup" — and records it against a meal. The recorded energy and macronutrients are computed from the catalog record, not estimated.

**Why this priority**: Equal first priority with search; neither is useful alone. Together they are the trustworthy logging path that must exist before any automated estimate is offered.

**Independent Test**: Record a weighed food and confirm the stored values equal the catalog values scaled by the weight, checked by hand.

**Acceptance Scenarios**:

1. **Given** a chosen food, **When** the person enters a weight, **Then** the energy and macronutrients shown are the catalog values scaled to that weight by simple proportion.
2. **Given** a chosen food that defines named portions, **When** the person picks one, **Then** the weight that portion represents is shown alongside it, so the person can see what they are agreeing to.
3. **Given** a chosen food, **When** the person changes the amount, **Then** the displayed values update immediately as they change it, without waiting for a round trip.
4. **Given** an entered amount, **When** the person records it, **Then** the values stored are recomputed authoritatively rather than trusted from the device, and the stored result is what the person subsequently sees.
5. **Given** an amount of zero, a negative amount, or a non-numeric amount, **When** the person attempts to record it, **Then** it is rejected with the reason stated.
6. **Given** an implausibly large amount, **When** the person records it, **Then** they are asked to confirm rather than silently blocked.
7. **Given** a recorded entry, **When** the person views it later, **Then** it is marked as an exact entry, distinguishable from an estimated one.

---

### User Story 3 - Add a food that is not in the catalog (Priority: P2)

A person cannot find a food, so they record it themselves — a name and the nutrition values from its packaging or their own knowledge — and it becomes available to them for future logging.

**Why this priority**: Any catalog has gaps, and regional foods will be the most common gap. Without this, the exact-value path dead-ends exactly where a person's diet is least generic. It is P2 because search over a stocked catalog covers the majority of cases first.

**Independent Test**: Record a custom food, then find and log it from search on a later day.

**Acceptance Scenarios**:

1. **Given** a person with no matching search result, **When** they choose to add the food, **Then** they can enter a name and nutrition values per a stated reference amount.
2. **Given** a person entering a custom food, **When** they omit energy, **Then** it is rejected; **When** they omit individual macronutrients, **Then** it is accepted with those recorded as unknown rather than as zero.
3. **Given** entered macronutrients whose implied energy differs materially from the entered energy, **When** the person saves, **Then** the discrepancy is pointed out and they may correct or keep it.
4. **Given** a saved custom food, **When** the person searches later, **Then** it appears in their results and is marked as their own.
5. **Given** a custom food, **When** another person searches, **Then** it does not appear for them.
6. **Given** a custom food already used in past entries, **When** the person edits its nutrition values, **Then** past entries retain the values that were in effect when they were recorded.

---

### User Story 4 - Browse and manage the food database (Priority: P3)

A person opens the food database destination, browses or searches everything available to them, and edits or removes the custom foods they created.

**Why this priority**: A management surface for what stories 1–3 create. Valuable for correcting a mistyped custom food, but the logging path works without it.

**Independent Test**: Create a custom food with a wrong value, correct it from the database screen, and confirm future entries use the corrected value.

**Acceptance Scenarios**:

1. **Given** a person on the food database, **When** it opens, **Then** their custom foods are listed and the wider catalog is searchable.
2. **Given** a custom food, **When** the person edits or deletes it, **Then** the change takes effect for future entries and past entries are unaffected.
3. **Given** a catalog food they did not create, **When** they attempt to edit it, **Then** they cannot, and are offered the option to create their own version instead.

---

### Edge Cases

- Two catalog foods have effectively the same name and differ only in preparation: both are returned, and the qualifier that distinguishes them is visible without opening either.
- A catalog record has energy but is missing one or more macronutrients: it remains usable, and totals derived from it report which components are incomplete rather than treating unknown as zero.
- A catalog record's values are per-unit rather than per-weight (for example, one egg): the reference amount is shown explicitly so the person is never guessing what "1" means.
- A person types faster than results return: the results displayed always correspond to the latest query, never an earlier one arriving late.
- A person searches with no connectivity: previously retrieved results and their own recent foods remain available; a new query states plainly that it needs connectivity.
- A person records an entry while offline: it fails visibly and retryably, and is not shown as logged.
- A person enters an amount in a unit the food does not define: only units the food actually supports are offered.
- The catalog is updated after a person logged from it: their past entries are unchanged, because each entry keeps the values used at the time.
- A custom food duplicates an existing catalog food: this is permitted, and the person's own version is ranked ahead of the catalog one for them.

## Requirements *(mandatory)*

### Functional Requirements

**Search**

- **FR-001**: Users MUST be able to search foods by name and see results without submitting a form.
- **FR-002**: System MUST return results tolerant of minor misspellings and word-order differences.
- **FR-003**: System MUST rank a person's own custom foods and their recently used foods above generic matches.
- **FR-004**: System MUST show, for every result, a name, a distinguishing qualifier where one exists, and energy per a stated reference amount.
- **FR-005**: System MUST display results corresponding to the most recently entered query, discarding responses to superseded queries.
- **FR-006**: System MUST offer recent and frequent foods when the query is empty.
- **FR-007**: System MUST offer the option to create a custom food from an empty result set.

**Amount entry and computation**

- **FR-008**: Users MUST be able to state an amount by weight.
- **FR-009**: Users MUST be able to state an amount by any named portion the food defines, and System MUST display the weight that portion represents.
- **FR-010**: System MUST compute energy and macronutrients by proportional scaling of the catalog record's values, and MUST NOT derive them by any other means.
- **FR-011**: System MUST update displayed values immediately as the amount changes, without requiring a completed request.
- **FR-012**: System MUST recompute the stored values authoritatively when the entry is recorded, and the authoritative result MUST be what is subsequently displayed.
- **FR-013**: System MUST reject non-positive and non-numeric amounts with a stated reason.
- **FR-014**: System MUST ask for confirmation on an implausibly large amount rather than rejecting it.
- **FR-015**: System MUST record each entry with the nutrition values in effect at the time, so later catalog changes do not alter history.
- **FR-016**: System MUST mark every entry created through this feature as an exact entry, distinguishable from an estimated one.
- **FR-017**: System MUST record incomplete macronutrient data as unknown, and MUST NOT substitute zero.

**Custom foods**

- **FR-018**: Users MUST be able to create a food with a name, a reference amount, and nutrition values.
- **FR-019**: System MUST require energy on a custom food and MUST permit individual macronutrients to be left unknown.
- **FR-020**: System MUST warn when entered macronutrients imply an energy value materially different from the entered energy, without blocking the save.
- **FR-021**: System MUST make a person's custom foods visible only to that person.
- **FR-022**: Users MUST be able to edit and delete their own custom foods, and MUST NOT be able to edit catalog foods they did not create.

**Availability**

- **FR-023**: System MUST make previously retrieved search results and the person's own recent foods readable without connectivity.
- **FR-024**: System MUST fail an attempt to record an entry without connectivity explicitly and retryably, and MUST NOT display it as recorded.

### Key Entities

- **Food**: something that can be eaten and has known nutrition values. Holds a name, optional distinguishing qualifiers such as brand and preparation, a reference amount, energy, macronutrients, an origin (published source or person-created), and an owner where person-created.
- **Portion**: a named amount of a specific food — "1 medium", "1 cup", "1 slice" — and the weight it represents.
- **Log entry**: a record that a person consumed a stated amount of a food at a stated time. Holds the amount, the computed values, a copy of the nutrition values used, and a marker that it came from an exact rather than an estimated source.
- **Usage history**: how often and how recently a person has logged each food, used only to order suggestions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For a list of 100 common foods, the intended food appears within the top five results in at least 90 cases.
- **SC-002**: Search results begin appearing within 500 milliseconds of a pause in typing on a normal connection.
- **SC-003**: A person can go from opening search to a recorded entry in under 20 seconds for a food they have logged before, and under 40 seconds for one they have not.
- **SC-004**: Displayed values respond to an amount change with no perceptible delay.
- **SC-005**: For 50 hand-checked cases, stored energy and macronutrients equal the catalog values scaled by the stated amount, to within rounding.
- **SC-006**: Zero entries are stored with unknown macronutrients recorded as zero.
- **SC-007**: 100% of entries created here are identifiable as exact entries.
- **SC-008**: Editing a custom food changes zero previously recorded entries.
- **SC-009**: At least 80% of testers, given a food not in the catalog, successfully record it themselves without assistance.
- **SC-010**: Every entry attempt made without connectivity results in a visible retryable failure — zero silent drops.

## Assumptions

- **The published nutrition source is unresolved and this feature is blocked on it.** PRD §9 open question 1 lists the choice between a licensed provider and a public dataset with manual regional curation as still open, and names this feature as what it blocks. This spec is deliberately written to be independent of that choice; the decision changes coverage, licensing, and ingestion effort, not behaviour. **It must be answered before implementation begins.**
- **Catalog data is read-only to the app.** Ingestion, refresh cadence, and curation of the published source are an operational concern, not user-facing behaviour, and are excluded here.
- **Reasonable defaults chosen where the PRD is silent**: search begins at two characters; ten results per page; "implausibly large" means an amount whose energy exceeds roughly 2000 units in one entry; nutrition values are held per 100 grams as the reference amount.
- **Macronutrients means energy, protein, carbohydrate, and fat.** Fibre, sugar, sodium, and micronutrients are recorded when the source provides them but are not required and are not displayed in this feature.
- **Custom foods are private to their creator.** No sharing, no promotion of a custom food into the shared catalog, no moderation — all deliberately excluded, as sharing would require review to avoid propagating bad data.
- **Weight is the primary unit**; volume is supported only through named portions that carry a weight, because converting volume to weight requires a density the catalog does not hold.
- **No barcode scanning**, per the PRD's explicit cut. This is the reason search quality carries so much weight, and it is the largest known risk to this feature's success.
- **Meals and the day view are not in this feature.** Entries are created here but organising, viewing, and editing them across a day belongs to `003-daily-log`.
- **Depends on** `001-foundation` for accounts, sessions, navigation, and failure behaviour.
