# Feature Specification: Weight Planning and Safety Rails

**Feature Branch**: `010-weight-planning`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §1 (M2 safety rails are non-negotiable), §0, §8; constitution V

## Overview

Turning a person's goal — lose, maintain, or gain weight — into a daily energy target and an honest projection of how long it will take.

This is the most dangerous feature in the product. A calorie tracker that hands someone an 800-a-day target causes real harm, and the people most motivated to seek an aggressive target are exactly the people most at risk from getting one. Every requirement below that constrains what the product will recommend is therefore a hard requirement, not a default: the product refuses rather than complies.

The safety constraints are enforced in two places independently — where the plan is produced and again before it is displayed — so that neither side can produce or render an unsafe target on its own. Both are covered by the same shared set of test cases, so the two implementations cannot quietly diverge.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get a safe daily target from a goal (Priority: P1)

A person states a target weight and a pace, and receives a daily energy target that is safe by construction, along with what it means in practice.

**Why this priority**: The feature's purpose. It is also where the safety constraints must be correct from the first line of code, because an unsafe target shipped once is harm done.

**Independent Test**: Request plans across a range of goals, including deliberately extreme ones, and confirm every produced target respects every floor and cap.

**Acceptance Scenarios**:

1. **Given** a person with the necessary body metrics, **When** they state a target weight and pace, **Then** they receive a daily energy target, the implied rate of change, and an estimated date of arrival.
2. **Given** any produced plan, **When** its target is computed, **Then** it is at or above 1200 for a female-calculated person and 1500 for a male-calculated person, and never below that person's resting energy expenditure.
3. **Given** any produced plan, **When** its deficit is computed, **Then** it does not exceed 25% of that person's total daily energy expenditure.
4. **Given** any produced plan, **When** its rate is computed, **Then** it does not exceed 1% of the person's body weight per week.
5. **Given** a person whose chosen pace would breach any floor or cap, **When** the plan is produced, **Then** the pace is reduced to the safe maximum, the person is told it was reduced and why, and the safe plan is what they receive.
6. **Given** a person whose target weight is below a body mass index of 18.5, **When** they request a plan, **Then** no plan is produced, and the healthy weight range for their height is shown instead.
7. **Given** a person missing a required body metric, **When** they request a plan, **Then** they are told which is missing and no plan is produced from a substituted value.
8. **Given** a produced plan, **When** it is displayed, **Then** the target is presented as an estimate based on population formulas, not as a precise personal requirement.

---

### User Story 2 - The client refuses an unsafe target too (Priority: P1)

Even if an unsafe target were to reach the app — through a defect, a stale response, or a tampered one — the app refuses to display it.

**Why this priority**: Equal first priority. This is defence in depth on the one requirement whose failure causes physical harm rather than inconvenience. A single point of enforcement is one defect away from harming someone.

**Independent Test**: Supply the app with a deliberately unsafe plan and confirm it is refused rather than rendered.

**Acceptance Scenarios**:

1. **Given** a plan whose target breaches any floor or cap, **When** the app receives it, **Then** it is not displayed as a plan, and the person is shown a safe fallback and an explanation.
2. **Given** a plan that would be refused, **When** it is refused, **Then** the refusal is recorded as a defect signal rather than silently discarded.
3. **Given** the same set of test cases, **When** they are run against both the producing side and the displaying side, **Then** both reach the same verdict on every case.

---

### User Story 3 - Understand and adjust the plan (Priority: P2)

A person sees what their plan implies — the daily target, the weekly rate, the projected date — and can change their goal or pace and see the effect before committing.

**Why this priority**: A plan a person does not understand is a plan they abandon or work around, and working around a target is exactly the behaviour to avoid. P2 because a safe plan must exist before it can be explained or adjusted.

**Independent Test**: Change pace and target and confirm the projected outcome updates and remains within every constraint.

**Acceptance Scenarios**:

1. **Given** a person with a plan, **When** they change their pace, **Then** the target, rate, and projected date update and remain within every constraint.
2. **Given** a person adjusting their goal, **When** any choice would breach a constraint, **Then** the boundary is shown before they commit rather than after.
3. **Given** a projected date, **When** it is displayed, **Then** it is presented as an estimate dependent on the accuracy of their logging, not as a promise.
4. **Given** a person who wants no deficit, **When** they choose to maintain, **Then** their target is their estimated total daily expenditure with no deficit applied.
5. **Given** a person who wants to gain weight, **When** they state that goal, **Then** a surplus plan is produced under an equivalent rate cap.

---

### User Story 4 - Track progress against the plan honestly (Priority: P2)

A person sees how their actual intake and their weight trend compare with their plan, and the plan adapts as their weight changes.

**Why this priority**: A plan set once and never revisited becomes wrong as weight changes, because expenditure falls with weight. P2 because the plan is useful the day it is set, but it degrades without this.

**Independent Test**: Record weight change over time and confirm the target is revised and the person is told it changed.

**Acceptance Scenarios**:

1. **Given** a person with a plan and logged days, **When** they view progress, **Then** their actual average intake is shown against their target, and their weight trend against the projection.
2. **Given** a person whose weight trend has changed materially, **When** the plan is revised, **Then** the new target still respects every floor and cap, and the person is told it changed and why.
3. **Given** a person behind their projection, **When** progress is displayed, **Then** it is stated factually, without language implying failure or urging a larger deficit.
4. **Given** a person who has reached their target weight, **When** progress is displayed, **Then** they are offered a maintenance plan rather than being left on a deficit.
5. **Given** a person whose logging is sparse, **When** progress is displayed, **Then** the comparison states how many days it rests on rather than implying a complete picture.

---

### User Story 5 - Planning is gated to adults (Priority: P1)

A person under 18 cannot obtain a plan. A person who has indicated pregnancy or breastfeeding cannot obtain a deficit plan. Both retain full access to logging.

**Why this priority**: Equal first priority. These are the two populations for whom an energy deficit recommendation carries the greatest risk, and the gate must exist before any plan can be produced at all rather than being added afterwards.

**Independent Test**: Attempt to obtain a plan as an under-18 account and as an account indicating pregnancy, and confirm both are refused while logging remains fully available.

**Acceptance Scenarios**:

1. **Given** a person whose date of birth puts them under 18, **When** they reach any planning surface, **Then** no plan is produced, the reason is stated plainly and without judgement, and logging remains fully available.
2. **Given** a person who has indicated pregnancy or breastfeeding, **When** they request a plan, **Then** no deficit plan is produced, and they are directed to discuss intake with a health professional.
3. **Given** a person with no date of birth recorded, **When** they request a plan, **Then** they are asked for it, and no plan is produced until age is known.
4. **Given** an under-18 person, **When** they use logging and statistics, **Then** nothing is withheld from them there.
5. **Given** a person who turns 18 while using the product, **When** they next request a plan, **Then** it is available.

---

### Edge Cases

- **A person repeatedly requests a more aggressive pace**: the cap holds every time, the explanation stays consistent, and nothing in the interface suggests the limit can be negotiated.
- **A person sets a target weight just above the body mass index 18.5 boundary, then edits it downward in small steps**: the refusal applies at the boundary regardless of the path taken to it.
- **A person's resting expenditure estimate exceeds the absolute floor for their sex** — for example a large person whose resting expenditure is above 1500: the target must not go below their resting expenditure, so the binding constraint is the higher of the two.
- **A person's target weight is above their current weight while they have selected a loss goal**: contradictory input is surfaced rather than producing a plan in the wrong direction.
- **A person's weight trend moves opposite to their goal**: the plan is revised within the constraints; the product does not respond by increasing the deficit beyond the cap.
- **A person under 18 has already been given a plan** because their date of birth was added later: the plan is withdrawn and the reason explained.
- **A person changes their stated sex used for calculation**: the applicable floor changes with it, and the plan is revised accordingly.
- **A person's logged intake is far below their target**: this is a signal worth noticing, and the product must not celebrate it. Whether to intervene is out of scope, but praising it is prohibited.
- **A person requests a plan while offline**: it fails visibly and retryably; a stale plan is displayed as stale rather than as current.
- **The two enforcement implementations disagree** on a case: this is a defect, the safe verdict prevails, and the shared test cases exist to prevent it reaching production.

## Requirements *(mandatory)*

### Functional Requirements

**Safety constraints — none of these may be relaxed by configuration or by user request**

- **FR-001**: System MUST NOT produce or display a daily energy target below 1200 for a female-calculated person or 1500 for a male-calculated person.
- **FR-002**: System MUST NOT produce or display a daily energy target below the person's estimated resting energy expenditure, and where that exceeds the absolute floor, the resting expenditure MUST be the binding constraint.
- **FR-003**: System MUST NOT produce a deficit exceeding 25% of the person's estimated total daily energy expenditure.
- **FR-004**: System MUST NOT produce a planned rate of loss exceeding 1% of the person's body weight per week.
- **FR-005**: System MUST NOT produce any plan whose target weight is below a body mass index of 18.5, and MUST show the healthy weight range for the person's height instead.
- **FR-006**: System MUST NOT produce any plan for a person under 18.
- **FR-007**: System MUST NOT produce a deficit plan for a person who has indicated pregnancy or breastfeeding.
- **FR-008**: System MUST reduce a requested pace to the safe maximum rather than refusing outright, and MUST tell the person it was reduced and why.
- **FR-009**: System MUST NOT produce a plan from a substituted or defaulted body metric; a missing input MUST be requested instead.
- **FR-010**: System MUST enforce every constraint in this section independently both where a plan is produced and before it is displayed.
- **FR-011**: System MUST refuse to display a plan that breaches any constraint, regardless of where it came from, and MUST record the refusal as a defect signal.
- **FR-012**: System MUST cover every constraint in this section with a shared set of test cases applied identically to both enforcement points.
- **FR-013**: System MUST require an explicit amendment to the project's governing principles, not a configuration change or a task-level decision, to alter any constraint in this section.

**Producing a plan**

- **FR-014**: Users MUST be able to state a goal of losing, maintaining, or gaining weight, with a target weight and a pace.
- **FR-015**: System MUST produce a daily energy target, the implied rate of change, and an estimated date of arrival.
- **FR-016**: System MUST produce a maintenance target equal to the person's estimated total daily expenditure with no deficit when maintenance is chosen.
- **FR-017**: System MUST apply an equivalent rate cap to weight-gain plans.
- **FR-018**: System MUST present every target and projection as an estimate dependent on population formulas and on the accuracy of the person's logging.
- **FR-019**: System MUST show the effect of a change to goal or pace before the person commits to it, including where a choice reaches a boundary.

**Age and state gating**

- **FR-020**: System MUST establish the person's age before producing any plan, and MUST request a date of birth if none is recorded.
- **FR-021**: System MUST withdraw an existing plan from a person subsequently established to be under 18, and MUST explain why.
- **FR-022**: System MUST leave logging, the daily log, and statistics fully available to people who cannot obtain a plan.
- **FR-023**: System MUST state a refusal to plan plainly, without judgement, and MUST direct a person who cannot receive a deficit plan for health-state reasons toward a health professional.

**Progress**

- **FR-024**: System MUST display actual average intake against target and the weight trend against the projection.
- **FR-025**: System MUST state how many logged days a progress comparison rests on.
- **FR-026**: System MUST revise the target as the weight trend changes, MUST keep the revised target within every constraint, and MUST tell the person it changed and why.
- **FR-027**: System MUST offer a maintenance plan when a person reaches their target weight rather than leaving them on a deficit.

**Copy**

- **FR-028**: System MUST NOT use language that rewards restriction, celebrates a large deficit, celebrates an intake below target, or shames a missed log or a missed projection.
- **FR-029**: System MUST make any streak or encouragement mechanic reward logging consistency only, and never a low intake.
- **FR-030**: System MUST NOT claim medical, dietetic, or clinical authority for any target it produces.

### Key Entities

- **Goal**: what a person is trying to do — lose, maintain, or gain — with a target weight and a chosen pace.
- **Plan**: the daily energy target derived from a goal, with the rate it implies, the projected arrival date, which constraints bound it, and whether the requested pace was reduced.
- **Safety verdict**: for a given plan and person, whether every constraint is satisfied, and which constraint binds. Produced identically by both enforcement points.
- **Safety test case**: one person's inputs paired with the expected verdict, shared byte-for-byte between the two enforcement points so neither can drift.
- **Progress comparison**: actual intake and weight trend against plan over a period, with the count of logged days it rests on.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across an exhaustive sweep of goal, pace, and body-metric combinations including deliberately extreme requests, zero produced plans breach any floor, cap, or refusal. This is a zero-tolerance measure.
- **SC-002**: Every shared safety test case produces an identical verdict at both enforcement points — zero disagreements.
- **SC-003**: Zero plans are displayed for accounts under 18, verified by attempting across a range of dates of birth including the day before and the day of an eighteenth birthday.
- **SC-004**: Zero deficit plans are produced for accounts indicating pregnancy or breastfeeding.
- **SC-005**: Zero plans are produced with a target below the greater of the applicable absolute floor and the person's resting energy expenditure.
- **SC-006**: Zero plans are produced targeting a weight below body mass index 18.5, across a sweep of target weights either side of the boundary for a range of heights.
- **SC-007**: A deliberately unsafe plan supplied to the app is refused rather than displayed, in 100% of attempts, and each refusal is recorded.
- **SC-008**: Zero plans are produced from a defaulted or substituted body metric.
- **SC-009**: A person whose pace was reduced is told so in 100% of cases, with the binding constraint named.
- **SC-010**: A review of every string in this feature finds zero instances of language rewarding restriction, celebrating a deficit or a low intake, or shaming the person.
- **SC-011**: 100% of people who cannot obtain a plan retain full access to logging and statistics.
- **SC-012**: At least 90% of testers, shown their target, correctly state it is an estimate rather than a clinically determined requirement.
- **SC-013**: Every constraint in the safety requirements section is covered by at least one automated test, and the test suite fails if any constraint is weakened.

## Assumptions

- **The safety constraints are taken verbatim from PRD §1 and the project's governing principles** and are not this specification's invention. They are restated here because this is the feature that would violate them.
- **The absolute floors are 1200 and 1500** and apply according to the sex used for calculation, as recorded in `009-body-metrics`. Where a person's resting expenditure exceeds their floor, the resting expenditure binds — the floors are a lower bound on the bound, not a target.
- **Reasonable defaults chosen where the PRD is silent**: paces offered as named options (gentle, moderate, and the safe maximum) rather than a free-entry rate, so an extreme request is harder to express; plans revised when the weight trend moves by more than 2% since the plan was set.
- **The product gives no dietary advice.** It produces an energy target and nothing about what to eat, which foods to avoid, or meal timing. This keeps it clear of clinical claims.
- **No detection of disordered eating.** The product does not attempt to identify at-risk behaviour, and the constraints and copy rules are the whole of its protection. **This is a deliberate limitation and a real residual risk**: the constraints prevent the product from recommending harm, but cannot prevent a person from using an accurate logging tool harmfully. Signposting to support resources is worth considering and is not specified here.
- **Age is self-declared** and unverified. Date-of-birth entry is trivially falsifiable, so the gate reduces but does not eliminate under-18 access to planning. Stronger verification is disproportionate for this product and would carry its own privacy cost.
- **Pregnancy and breastfeeding are self-declared** in `009-body-metrics` and used here.
- **Expenditure figures are population estimates** from `009-body-metrics`, carrying real per-person error. A plan is therefore approximate even when correctly computed, which is why FR-018 requires it be presented as an estimate and why progress tracking exists.
- **Depends on** `009-body-metrics` for weight trend, height, age, sex, activity level, and health-state indications; `003-daily-log` and `007-stats-dashboard` for actual intake; `001-foundation` for accounts. The daily target this feature produces is what `003-daily-log` and `007-stats-dashboard` display progress against.
