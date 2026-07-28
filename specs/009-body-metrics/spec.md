# Feature Specification: Body Metrics — Weight, Height, and Derived Figures

**Feature Branch**: `009-body-metrics`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §0 (M2), §1, §8; constitution V

## Overview

Recording a person's weight over time, their height, and the figures derived from them: body mass index, resting energy expenditure, and total daily energy expenditure. It is the factual half of the second milestone — measurement and arithmetic, with no advice, no targets, and no plans.

Planning is deliberately a separate feature (`010-weight-planning`) because that is where the safety rails live. This feature can therefore be built and shipped without any risk of generating an unsafe recommendation, since it generates no recommendations at all.

Two things shape it. Body weight fluctuates by one to two kilograms day to day from water and food in transit, so a raw reading is a poor signal and a smoothed trend is the honest one. And every figure here is an estimate from a population formula, not a measurement of this person, which the presentation must not obscure.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record weight over time (Priority: P1)

A person records their weight, sees it added to a history, and can correct or remove a reading.

**Why this priority**: Everything else in this feature and the next derives from a weight history. On its own it is already useful — a weight log with a trend is a complete, valuable thing.

**Independent Test**: Record several weights across several days, and confirm the history and trend display them correctly and that a reading can be corrected and removed.

**Acceptance Scenarios**:

1. **Given** a person on the weight screen, **When** they record a weight, **Then** it is added to their history against the current local date.
2. **Given** a person recording a weight, **When** they choose a past date, **Then** it is recorded against that date.
3. **Given** two readings on the same date, **When** the second is recorded, **Then** the person is told one already exists and chooses whether to replace it.
4. **Given** an existing reading, **When** the person corrects or deletes it, **Then** the history and every derived figure update.
5. **Given** a weight outside a plausible human range, **When** it is submitted, **Then** it is rejected with the reason stated.
6. **Given** a weight that differs implausibly from the person's recent readings, **When** it is submitted, **Then** they are asked to confirm rather than blocked, since a unit mix-up and a real change look alike.
7. **Given** a person's preferred unit, **When** they record and view weights, **Then** the same unit is used throughout, and changing it converts the display without altering stored history.
8. **Given** a weight recorded without connectivity, **When** it is submitted, **Then** it fails visibly and retryably and is not shown as recorded.

---

### User Story 2 - See the trend rather than the noise (Priority: P1)

A person sees their weight over time as a smoothed trend alongside the individual readings, so a two-kilogram overnight jump does not read as two kilograms of gain.

**Why this priority**: Equal first priority with recording. A raw weight chart is actively misleading — it invites people to react to water weight, which is the opposite of useful. Displaying a trend is what makes the history honest, and this is the feature where that honesty is established.

**Independent Test**: Record a deliberately noisy series and confirm the trend line is materially smoother than the readings and does not overreact to a single outlier.

**Acceptance Scenarios**:

1. **Given** a weight history, **When** it is displayed, **Then** both individual readings and a smoothed trend are shown, distinguishable from each other.
2. **Given** a single unusually high or low reading, **When** the trend is computed, **Then** the trend moves by substantially less than the reading deviates.
3. **Given** a weight history, **When** a rate of change is displayed, **Then** it is derived from the trend and not from the difference between two raw readings.
4. **Given** fewer readings than the trend needs to be meaningful, **When** the history is displayed, **Then** the trend is withheld or marked provisional rather than presented as reliable.
5. **Given** a gap in recording, **When** the trend is displayed, **Then** the gap is visible rather than bridged by a straight line implying readings that do not exist.

---

### User Story 3 - See derived figures and what they mean (Priority: P2)

A person enters their height, age, and sex, and sees their body mass index, resting energy expenditure, and total daily energy expenditure — each labelled as an estimate, with the healthy weight range for their height shown.

**Why this priority**: These figures are the inputs planning will need and are informative on their own. P2 because the weight log and trend deliver value first, and because these figures require personal details a person may not want to give immediately.

**Independent Test**: Enter known height, age, sex, and activity level and confirm each derived figure matches hand calculation from the stated formula.

**Acceptance Scenarios**:

1. **Given** a person with a recorded weight and height, **When** body mass index is displayed, **Then** it matches the standard calculation and is shown with the healthy range for their height.
2. **Given** a person with weight, height, age, and sex recorded, **When** resting energy expenditure is displayed, **Then** it matches the stated formula's result.
3. **Given** a person who has stated an activity level, **When** total daily energy expenditure is displayed, **Then** it is their resting expenditure scaled by the factor for that level, and the factor is visible.
4. **Given** any derived figure, **When** it is displayed, **Then** it is labelled as an estimate from a population formula rather than a measurement of that person.
5. **Given** a person missing an input a figure requires, **When** that figure would be displayed, **Then** it is omitted with the missing input named, and no default is substituted.
6. **Given** a body mass index below or above the healthy range, **When** it is displayed, **Then** the healthy range is stated factually, without alarming or judgemental language.
7. **Given** a change to weight, height, age, or activity level, **When** it is saved, **Then** every derived figure recomputes.

---

### User Story 4 - Keep the figures current as weight changes (Priority: P3)

As a person's weight changes, the derived figures follow, using the trend rather than the latest raw reading.

**Why this priority**: Correctness of an already-delivered capability rather than new capability, but it matters: expenditure estimates that jump around with water weight would make any plan built on them unstable.

**Independent Test**: Record a noisy series and confirm derived expenditure figures follow the trend rather than each individual reading.

**Acceptance Scenarios**:

1. **Given** a weight history with noise, **When** expenditure figures are derived, **Then** they use the trend weight rather than the most recent raw reading.
2. **Given** no trend is yet available, **When** expenditure figures are derived, **Then** the most recent reading is used and the figure is marked provisional.

---

### Edge Cases

- A person records weight in one unit and later switches: stored history is unchanged and only the display converts, so no reading is silently rescaled.
- A person enters height in a unit combination such as feet and inches: it is accepted and stored in one canonical form.
- A person's stated sex is neither of the two the formula distinguishes: the formula requires one of two inputs, so the person must be able to state which one to compute with, separately from how they identify, and be told plainly why the question is asked. **This is a real limitation of the population formula and must be handled respectfully rather than by forcing a single answer.**
- A person under 18 uses this feature: recording weight and viewing figures is permitted; body mass index for under-18s is interpreted against age-specific charts rather than the adult range, and the adult range must therefore not be shown to them as if it applied.
- A person is pregnant: weight gain is expected and the healthy-range framing does not apply. A pregnancy state must suppress healthy-range comparison, and it is the same flag that disables planning in `010-weight-planning`.
- Age is derived from a date of birth that makes the person implausibly old or young: rejected with the reason stated.
- Two devices record a weight for the same date: one reading stands per date, and the person sees the stored one.
- A person deletes every weight reading: derived figures are withheld rather than computed from nothing.
- A person's height changes: permitted without special handling; adults' rarely does, and adolescents' does.
- The device's date is wrong when a reading is recorded: the reading's date can be corrected afterwards.

## Requirements *(mandatory)*

### Functional Requirements

**Recording weight**

- **FR-001**: Users MUST be able to record a weight against the current local date or a past date.
- **FR-002**: System MUST hold at most one reading per person per date, and MUST ask before replacing an existing one.
- **FR-003**: Users MUST be able to correct and delete readings, with all derived figures updating.
- **FR-004**: System MUST reject a weight outside a plausible human range, stating the reason.
- **FR-005**: System MUST ask for confirmation on a reading that deviates implausibly from recent readings, rather than rejecting it.
- **FR-006**: Users MUST be able to choose their weight unit, and System MUST convert only the display, never the stored history.
- **FR-007**: System MUST fail a recording attempted without connectivity explicitly and retryably, and MUST NOT show it as recorded.

**Trend**

- **FR-008**: System MUST display individual readings and a smoothed trend, visually distinguishable.
- **FR-009**: System MUST compute the trend such that a single outlying reading moves it by substantially less than the reading deviates.
- **FR-010**: System MUST derive any displayed rate of change from the trend, not from the difference between raw readings.
- **FR-011**: System MUST withhold or mark provisional a trend computed from too few readings.
- **FR-012**: System MUST make gaps in recording visible rather than interpolating across them.

**Personal details**

- **FR-013**: Users MUST be able to record height, date of birth, and the sex the formula is to be computed with, and to change any of them.
- **FR-014**: System MUST explain why sex and date of birth are requested.
- **FR-015**: Users MUST be able to state an activity level from a defined set, with what each level means described.
- **FR-016**: System MUST reject an implausible date of birth, stating the reason.

**Derived figures**

- **FR-017**: System MUST compute body mass index from weight and height by the standard calculation, and MUST display the healthy weight range for the person's height alongside it.
- **FR-018**: System MUST compute resting energy expenditure by a single named, documented formula.
- **FR-019**: System MUST compute total daily energy expenditure as resting expenditure scaled by the person's activity factor, and MUST display the factor used.
- **FR-020**: System MUST use the trend weight for derived expenditure figures where a trend is available, and MUST mark the figure provisional when using a single reading instead.
- **FR-021**: System MUST label every derived figure as an estimate produced by a population formula.
- **FR-022**: System MUST omit any figure whose inputs are incomplete, naming the missing input, and MUST NOT substitute a default value.
- **FR-023**: System MUST recompute every derived figure when any input changes.
- **FR-024**: System MUST NOT present the adult healthy range as applicable to a person under 18.
- **FR-025**: System MUST suppress healthy-range comparison for a person who has indicated pregnancy or breastfeeding.
- **FR-026**: System MUST state a body mass index outside the healthy range factually, without alarming, judgemental, or congratulatory language.

**Scope boundary**

- **FR-027**: This feature MUST NOT produce any target, recommendation, plan, or projection. It records measurements and computes figures only.

### Key Entities

- **Weight reading**: one person's weight on one local date, with the unit it was entered in.
- **Weight trend**: the smoothed series derived from a person's readings, with a marker for whether it rests on enough readings to be meaningful.
- **Body profile**: a person's height, date of birth, the sex used for calculation, activity level, and any pregnancy or breastfeeding indication.
- **Derived figures**: body mass index, resting energy expenditure, and total daily energy expenditure, each with the inputs and formula version used and a marker of whether it is provisional.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For 50 hand-checked cases, body mass index, resting expenditure, and total expenditure match hand calculation from the stated formulas.
- **SC-002**: Given a series with a single reading deviating by 2 kilograms, the trend moves by less than 0.5 kilograms.
- **SC-003**: Zero displayed rates of change are computed from the difference between two raw readings.
- **SC-004**: Changing the display unit alters zero stored readings, verified by comparing stored values before and after.
- **SC-005**: 100% of derived figures are labelled as estimates.
- **SC-006**: Zero derived figures are displayed using a substituted default for a missing input.
- **SC-007**: A person under 18 is never shown the adult healthy range as applying to them, across all screens displaying body mass index.
- **SC-008**: A person indicating pregnancy or breastfeeding is never shown a healthy-range comparison.
- **SC-009**: A review of this feature's copy finds zero instances of alarming, judgemental, or congratulatory language about a person's body.
- **SC-010**: Zero targets, recommendations, or projections are produced anywhere in this feature.
- **SC-011**: A person can record a weight in under 10 seconds.
- **SC-012**: At least 85% of testers correctly state, when shown their expenditure figure, that it is an estimate rather than a measurement.

## Assumptions

- **Resting energy expenditure uses the Mifflin-St Jeor equation**, named in PRD §2 as the intended formula. It requires weight, height, age, and one of two sex inputs.
- **Reasonable defaults chosen where the PRD is silent**: plausible weight range 20 to 500 kilograms; an implausible deviation is more than 5 kilograms from the recent trend; the trend needs at least three readings across at least seven days; five activity levels with standard multipliers.
- **The smoothing method is a product decision, not specified here.** PRD §2 names exponentially weighted smoothing; what matters behaviourally is that a single outlier moves the trend far less than it deviates, which SC-002 tests.
- **Weight is stored in one canonical unit** with display conversion, so that unit changes can never corrupt history.
- **Body composition is out of scope** — no body fat percentage, no measurements, no photographs. Body mass index is a crude measure that ignores composition, and this is a known limitation of what the feature reports.
- **No integration with scales, health platforms, or wearables.** All readings are entered by hand. Automatic import is a plausible later feature and nothing here should preclude it.
- **This feature is available to people under 18**, since recording weight is not a restriction behaviour. Only planning is age-gated, in `010-weight-planning`. The consequence is that this feature must handle under-18 body mass index interpretation correctly rather than assuming adult users.
- **The sex input is a calculation input, not an identity claim**, and must be presented as such. Offering only two values is a limitation of the population formula, and the product should say so rather than implying the two are exhaustive of people.
- **Known source gap**: PRD v1 §5.2, referenced by PRD v2 §8 as the source for the data model, is not present in this repository. Entities here are derived from PRD v2's own content.
- **Depends on** `001-foundation` for accounts and failure behaviour. It does not depend on any logging feature, and can ship independently of them.
