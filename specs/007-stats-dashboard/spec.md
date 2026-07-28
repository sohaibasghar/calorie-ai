# Feature Specification: Statistics Dashboard

**Feature Branch**: `007-stats-dashboard`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §8 (feature slicing), §5; constitution X, XII

## Overview

Where a person looks to see patterns rather than a single day: intake over a week, a fortnight, a month, how it compares with their target, and what their eating is actually made of. It turns a pile of daily logs into something a person can draw a conclusion from.

Two rules govern it. Every period is bucketed by the local day already stored on each entry — never recomputed from a shared reference timezone at the time of viewing, which would silently shift totals for anyone not living at that reference. And a period containing incomplete or missing data must say so, because an average silently computed over three logged days out of seven is worse than no average at all.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See intake over a period (Priority: P1)

A person picks a period — a week, a fortnight, a month — and sees their energy intake across it, day by day, with the period's average and its comparison against their target.

**Why this priority**: The core of the feature and the reason the destination exists. A single day tells a person nothing; a week tells them whether they are on course.

**Independent Test**: Log a known set of days and confirm the period view's per-day figures, average, and target comparison match hand calculation.

**Acceptance Scenarios**:

1. **Given** a person with logged days, **When** they open statistics, **Then** they see energy per day across the selected period.
2. **Given** a selected period, **When** it is displayed, **Then** the average per day is shown, computed over days with data only, and the number of days with data is stated.
3. **Given** a person with a daily target, **When** a period is displayed, **Then** the target is shown against the daily figures and the period's surplus or deficit relative to it is stated.
4. **Given** a person switching between week, fortnight, and month, **When** they switch, **Then** the figures recompute for the new period without leaving the screen.
5. **Given** a period in which some days have no entries, **When** it is displayed, **Then** those days are shown as having no data rather than as zero, and the average excludes them.
6. **Given** a period in which some days contain entries with unknown components, **When** derived figures are displayed, **Then** those figures are marked incomplete.
7. **Given** a person with no logged days at all, **When** they open statistics, **Then** they are told what to do to see something here rather than shown empty axes.

---

### User Story 2 - See what the intake is made of (Priority: P2)

A person sees how their energy divides between protein, carbohydrate, and fat over a period, and how that compares with any targets they have.

**Why this priority**: The main reason people look beyond energy, and cheap once the period machinery from story 1 exists. P2 because energy alone already makes the screen worth opening.

**Independent Test**: Log days with known macronutrient content and confirm the displayed composition matches hand calculation.

**Acceptance Scenarios**:

1. **Given** a period with logged days, **When** composition is displayed, **Then** protein, carbohydrate, and fat totals and their shares of energy are shown.
2. **Given** entries with unknown macronutrients within the period, **When** composition is displayed, **Then** the affected components are marked incomplete and are not treated as zero.
3. **Given** a person with macronutrient targets, **When** composition is displayed, **Then** actual is shown against target.
4. **Given** a period where no entry carries macronutrient data, **When** composition is displayed, **Then** it says so rather than displaying an empty division.

---

### User Story 3 - Distinguish measured from estimated (Priority: P2)

A person can see how much of a period's data came from exact entries and how much from photograph estimates, so they know how much to trust the trend.

**Why this priority**: The product's honesty requirement does not stop at the individual meal. A month that is 90% estimates carries a different weight than one that is 90% weighed, and a person drawing conclusions deserves to know which they have. P2 because the trend is useful before this exists, but it is what stops the trend being over-trusted.

**Independent Test**: Log a period mixing exact and estimated entries and confirm the split is displayed and matches the entries.

**Acceptance Scenarios**:

1. **Given** a period containing both exact and estimated entries, **When** it is displayed, **Then** the proportion of the period's energy from each source is shown.
2. **Given** a period made entirely of estimates, **When** it is displayed, **Then** the person is told the figures rest wholly on estimates.
3. **Given** any derived figure in the period, **When** it is displayed, **Then** it does not imply a precision greater than its sources support.

---

### User Story 4 - Look back at a specific meal (Priority: P3)

A person browsing a period taps a day and reaches that day's log, and from there a specific meal, including its photograph.

**Why this priority**: Closes the loop between pattern and cause — "why was Tuesday high" needs Tuesday's meals. P3 because it is navigation into features that already exist rather than new capability.

**Independent Test**: From a period view, reach a specific past meal and its photograph.

**Acceptance Scenarios**:

1. **Given** a period view, **When** the person selects a day, **Then** that day's log opens.
2. **Given** a past meal that was photograph-derived, **When** the person opens it, **Then** its photograph is shown if still retained, and its absence is stated plainly if not.

---

### Edge Cases

- **A period spanning a timezone move by the person**: each day counts the entries assigned to it, with no day double-counted and none dropped.
- **A period spanning a daylight-saving transition**: same rule; the local day stored on the entry governs.
- **A partially logged day** — the person logged breakfast and stopped: it counts as a day with data, its total is genuinely low, and the product does not distinguish "ate little" from "logged little". This is a real limitation and must be visible rather than hidden inside an average.
- A period with exactly one logged day: an average is shown but flagged as resting on a single day.
- A person changes their target mid-period: the target shown against each day is the one in force for that day, not the current one.
- A person deletes entries after viewing statistics: figures reflect the deletion on next view.
- The period extends before the account existed: those days show as having no data, not as an error.
- A person with a very long history opens a month view: it remains responsive.
- A person opens statistics with no connectivity: previously retrieved figures are displayed, with their age indicated; a period never retrieved states that it needs connectivity.
- All of a period's entries are incomplete in one component: that component reports as unavailable rather than as a partial figure that looks whole.

## Requirements *(mandatory)*

### Functional Requirements

**Periods and bucketing**

- **FR-001**: Users MUST be able to view daily, weekly, fortnightly, and monthly views of their intake.
- **FR-002**: System MUST bucket every figure by the local day already stored on each entry, and MUST NOT derive the day from a shared reference timezone at the time of viewing.
- **FR-003**: System MUST count each entry in exactly one day and one period.
- **FR-004**: Users MUST be able to move between periods and change period length without leaving the screen.

**Figures and honesty about them**

- **FR-005**: System MUST display energy per day across the selected period.
- **FR-006**: System MUST compute averages over days with data only, and MUST state how many days had data.
- **FR-007**: System MUST distinguish a day with no entries from a day totalling zero.
- **FR-008**: System MUST mark any figure derived from entries with unknown components as incomplete, and MUST NOT treat unknown as zero.
- **FR-009**: System MUST report a component as unavailable when no entry in the period carries it.
- **FR-010**: System MUST flag an average resting on a small number of days.
- **FR-011**: System MUST NOT present derived figures with a precision their sources do not support.

**Target comparison**

- **FR-012**: System MUST display the person's daily target against the daily figures when one is set, and MUST omit the comparison when none is set.
- **FR-013**: System MUST use, for each day, the target in force on that day rather than the current target.
- **FR-014**: System MUST state a period's surplus or deficit against target factually, without language rewarding restriction or shaming the person.

**Composition**

- **FR-015**: System MUST display protein, carbohydrate, and fat totals and their shares of energy for a period.
- **FR-016**: System MUST display actual against target for macronutrients when targets are set.

**Source transparency**

- **FR-017**: System MUST display the proportion of a period's energy that came from exact entries versus estimated ones.
- **FR-018**: System MUST tell the person when a period's figures rest wholly on estimates.

**Navigation**

- **FR-019**: Users MUST be able to reach a specific day's log from a period view, and a specific meal from there.
- **FR-020**: System MUST state plainly when a past meal's photograph is no longer available.

**Availability**

- **FR-021**: System MUST render previously retrieved figures without connectivity and MUST indicate their age.
- **FR-022**: System MUST state that a never-retrieved period requires connectivity rather than showing it as empty.

### Key Entities

- **Period**: a contiguous range of a person's local days — a day, a week, a fortnight, a month — and the unit statistics are computed over.
- **Daily aggregate**: one person's totals for one local day, with a marker for whether any contributing entry had unknown components, and the split of its energy between exact and estimated sources.
- **Period aggregate**: totals, averages, and composition across a period, with the count of days that had data and the completeness markers carried up from its days.
- **Target as at a date**: the person's daily energy and macronutrient targets in force on a given day, so historical comparison uses the target that applied then.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For 100 entries recorded across a range of local times and at least three timezones, including entries either side of a daylight-saving transition, every entry is counted in exactly one day and one period. Zero misassignments and zero double-counting.
- **SC-002**: For 30 hand-checked periods, displayed totals, averages, and composition match hand calculation.
- **SC-003**: Averages over periods containing unlogged days exclude those days in 100% of cases, and the number of days with data is always stated.
- **SC-004**: Zero figures are displayed that treat an unknown component as zero.
- **SC-005**: A period view renders within 1 second for a person with 12 months of history.
- **SC-006**: The exact-versus-estimated split is displayed for every period containing entries, and matches the underlying entries in 100% of hand-checked cases.
- **SC-007**: At least 85% of testers, shown a period containing unlogged days, correctly state that the average covers only the logged days.
- **SC-008**: A review of the screen's copy finds zero instances of language rewarding restriction or shaming a logged intake.
- **SC-009**: Changing the target does not alter any historical day's displayed target — zero retroactive changes.
- **SC-010**: Statistics render from previously retrieved data when offline in 100% of attempts where that period had been retrieved before.

## Assumptions

- **Weeks begin on Monday**, and a fortnight is two such weeks. A person-configurable week start is out of scope.
- **Months are calendar months** in the person's local time.
- **Reasonable defaults chosen where the PRD is silent**: "a small number of days" means fewer than three; periods extend back to account creation and no further; no data export from this screen, since export is its own drawer destination and its own later feature.
- **Weight and body metrics are not shown here.** They belong to `009-body-metrics`, which owns its own trend display.
- **The chart presentation approach is unresolved.** PRD §9 open question 3 leaves the choice of charting approach open. It affects visual quality and effort, not the behaviour specified here.
- **A partially logged day is indistinguishable from a day of genuinely low intake.** The product cannot tell these apart, and pretending otherwise would require asking the person to declare a day complete. The mitigation is stating the number of days with data rather than inferring completeness.
- **No insights, predictions, or coaching.** No trend extrapolation, no "you will reach X by Y" — that is planning, and it belongs to `010-weight-planning` where the safety rails live.
- **No comparison against other people**, and no social features of any kind.
- **Depends on** `003-daily-log` for daily aggregates and their assigned days, `002-food-catalog` and `006-meal-confirmation` for the entries and their source markers. Target values come from `010-weight-planning` where set; before that feature exists, a target may be absent and the comparison is simply omitted.
