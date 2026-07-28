# Feature Specification: Evaluation Harness — Measuring Estimate Accuracy

**Feature Branch**: `008-eval-harness`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §1, §6, §8; constitution XI

## Overview

The programme that measures how accurate the photograph estimate actually is, and blocks any change that makes it worse. It is a first-class feature, not a chore: it is the entire difference between a product whose accuracy improves and one frozen at whatever its first version happened to achieve.

Its users are the people building the product, not the people eating the food. That does not make it less of a product requirement — the accuracy claims in `006-meal-confirmation` and the target in PRD §1 are unverifiable assertions without it.

Its central discipline: the reference set of photographs and their true values must never be used to inform the estimation instructions. A held-out set that leaks into the instructions stops measuring accuracy and starts measuring memorisation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Score the estimate against known truth (Priority: P1)

Someone runs the estimation process over a reference set of photographs whose true nutrition values were established by weighing, and gets back accuracy figures: how often the food was identified correctly, and how far off the energy and portion were.

**Why this priority**: Without a measurement there is no accuracy programme. This one story turns the product's accuracy claim from an assertion into a number.

**Independent Test**: Run the full reference set and obtain food-identification accuracy, energy error, and portion error figures.

**Acceptance Scenarios**:

1. **Given** a reference set of photographs with known true values, **When** an evaluation is run, **Then** it reports food-identification accuracy, energy error, and portion error across the set.
2. **Given** an evaluation run, **When** it reports error, **Then** it reports both a central figure and the spread, so a good average concealing severe outliers is visible.
3. **Given** an evaluation run, **When** it completes, **Then** results are broken down by food category and by difficulty, so a weakness in one class of meal is not hidden inside an overall figure.
4. **Given** an evaluation run, **When** it completes, **Then** per-photograph results are retained so any individual failure can be inspected.
5. **Given** an evaluation run, **When** it completes, **Then** it reports what it cost and how long it took.

---

### User Story 2 - Measure identification separately from the rest (Priority: P1)

Someone runs only the food-identification stage against the reference set, without any nutrition matching, computation, or storage, and scores it on its own.

**Why this priority**: Equal first priority. A single blended accuracy number cannot tell you whether a bad result came from misidentifying the food, failing to match it, or misjudging the portion — and so cannot tell you what to fix. This is why the pipeline in `005-analysis-pipeline` is required to have separately invocable stages.

**Independent Test**: Run identification alone against the reference set and obtain identification accuracy with no data written to the meal log.

**Acceptance Scenarios**:

1. **Given** the reference set, **When** identification alone is run, **Then** identification accuracy is reported without any nutrition matching or persistence occurring.
2. **Given** the reference set, **When** matching is scored separately, **Then** the proportion of correctly identified foods that reached the right nutrition record is reported.
3. **Given** the reference set, **When** portion estimation is scored separately, **Then** portion error is reported independently of whether the food was identified correctly.
4. **Given** an overall error figure, **When** it is reported, **Then** its attribution across identification, matching, and portion is stated.

---

### User Story 3 - Block a change that makes accuracy worse (Priority: P1)

A change to the estimation instructions, the model configuration, or the matching behaviour is scored against the reference set before it can be released, and a regression stops it.

**Why this priority**: Equal first priority. Measurement that does not gate anything gets ignored within a month. This is the mechanism that makes accuracy a constraint rather than a report.

**Independent Test**: Introduce a deliberately worse change and confirm the gate rejects it; introduce a neutral change and confirm it passes.

**Acceptance Scenarios**:

1. **Given** a change to instructions, configuration, or matching, **When** it is proposed for release, **Then** it is scored against the reference set and the result compared with the current baseline.
2. **Given** a change that worsens any tracked accuracy measure beyond a defined tolerance, **When** the comparison completes, **Then** release is blocked and the specific worsened measure is named.
3. **Given** a change that improves or leaves accuracy unchanged, **When** the comparison completes, **Then** it is permitted and the new figures become available as a baseline.
4. **Given** a blocked change, **When** someone needs to release it regardless, **Then** doing so requires an explicit recorded override rather than silently bypassing the gate.

---

### User Story 4 - Compare two configurations against each other (Priority: P2)

Someone runs the same reference set through two different configurations — different model versions, different instruction versions, different settings — and compares accuracy, latency, and cost side by side.

**Why this priority**: This is how the open question of which model to pin actually gets answered, with the cost trade-off visible rather than guessed. P2 because the baseline measurement and the gate are the foundation this builds on.

**Independent Test**: Score two distinct configurations over the same set and obtain a comparison including accuracy, latency, and cost per estimate.

**Acceptance Scenarios**:

1. **Given** two configurations, **When** both are scored over the same reference set, **Then** accuracy, latency, and cost per estimate are reported for each.
2. **Given** a comparison, **When** it is reported, **Then** whether an accuracy difference is meaningful given the set size is indicated, rather than presenting any difference as significant.
3. **Given** a comparison, **When** a cheaper configuration has worse accuracy, **Then** the trade-off is expressed in terms of the expected effect on how often people must correct estimates.

---

### User Story 5 - Learn from what real people corrected (Priority: P2)

Someone examines the corrections real people made to real estimates, grouped by what went wrong, and uses them to find weaknesses the curated reference set does not cover.

**Why this priority**: The reference set is finite and chosen by the team, so it embeds the team's assumptions about what is hard. Real corrections reveal what is actually hard for real diets. P2 because it depends on `006-meal-confirmation` having captured corrections and on there being real usage to draw from.

**Independent Test**: With correction records present, obtain a breakdown of correction kinds and the foods most frequently corrected.

**Acceptance Scenarios**:

1. **Given** captured correction records, **When** they are examined, **Then** they are grouped by correction kind and by the food involved.
2. **Given** correction records, **When** they are examined, **Then** the correction rate is reported overall and per configuration version.
3. **Given** correction records, **When** a food is corrected disproportionately often, **Then** it is surfaced as a candidate for the reference set.
4. **Given** correction records used in this way, **When** they are used, **Then** they remain attributable to the configuration and instruction versions in force at the time.

---

### Edge Cases

- **A reference photograph appears, in any form, in the estimation instructions**: this invalidates the measurement entirely, and must be prevented and checked for rather than trusted not to happen.
- The reference set is too small to distinguish two configurations: this is reported as an inconclusive comparison rather than a winner being declared on noise.
- The reference set over-represents one cuisine or one meal type: the per-category breakdown makes it visible, and it is a known and stated limitation of any figure derived from the set.
- An evaluation run fails partway: partial results are reported as partial, and never compared against a baseline as though complete.
- A reference photograph's true values were recorded wrongly: an item consistently failing across every configuration is surfaced for re-checking, since the fault may be in the reference rather than the estimate.
- Two evaluation runs of the same configuration produce different results due to non-determinism in the estimation provider: variance across repeat runs is reported, so a difference within that variance is not mistaken for an improvement.
- The gate has no baseline yet, on the first ever run: the run establishes the baseline and does not block.
- Provider cost limits are exhausted mid-run: the run stops and reports incompleteness rather than reporting a figure over a partial set.
- Correction records exist only for configurations no longer in use: they are still usable for finding weak foods, but their correction rate is not compared with the current one.

## Requirements *(mandatory)*

### Functional Requirements

**The reference set**

- **FR-001**: System MUST maintain a reference set of meal photographs whose true nutrition values were established by weighing.
- **FR-002**: System MUST hold each reference photograph's true values as the composing foods and their weights, not only a total, so identification, matching, and portion can be scored separately.
- **FR-003**: System MUST NOT include any reference photograph, or its true values, in the instructions given for estimation.
- **FR-004**: System MUST provide a check that the held-out set has not leaked into the instructions, rather than relying on convention.
- **FR-005**: System MUST record each reference photograph's category and difficulty so results can be broken down.

**Scoring**

- **FR-006**: System MUST report food-identification accuracy, energy error, and portion error across the reference set.
- **FR-007**: System MUST report both a central error figure and its spread.
- **FR-008**: System MUST break results down by food category and by difficulty.
- **FR-009**: System MUST retain per-photograph results for inspection.
- **FR-010**: System MUST report the cost and duration of every evaluation run.
- **FR-011**: System MUST report variance across repeat runs of an identical configuration.

**Stage isolation**

- **FR-012**: System MUST be able to run food identification alone, without nutrition matching, computation, or persistence.
- **FR-013**: System MUST score matching separately, reporting how often a correctly identified food reached the right nutrition record.
- **FR-014**: System MUST score portion estimation independently of identification correctness.
- **FR-015**: System MUST attribute overall error across identification, matching, and portion.

**The gate**

- **FR-016**: System MUST score any change to estimation instructions, model configuration, or matching behaviour against the reference set before release.
- **FR-017**: System MUST block release when a tracked measure worsens beyond a defined tolerance, and MUST name the measure that worsened.
- **FR-018**: System MUST require an explicit recorded override to release a blocked change.
- **FR-019**: System MUST treat a first run with no baseline as establishing the baseline rather than as a failure.
- **FR-020**: System MUST NOT compare an incomplete run against a baseline as though it were complete.

**Comparison**

- **FR-021**: System MUST score two or more configurations over the same reference set and report accuracy, latency, and cost per estimate for each.
- **FR-022**: System MUST indicate whether an observed difference is meaningful given the size of the set and the measured run-to-run variance.
- **FR-023**: System MUST express a cost-versus-accuracy trade-off in terms of its expected effect on correction rate.

**Real corrections**

- **FR-024**: System MUST group captured corrections by kind and by the food involved.
- **FR-025**: System MUST report correction rate overall and per configuration version.
- **FR-026**: System MUST surface disproportionately corrected foods as candidates for the reference set.

**Attribution**

- **FR-027**: System MUST attribute every evaluation result and every correction to the exact configuration version and instruction version in force.
- **FR-028**: System MUST NOT accept a floating or implicitly-resolved configuration version in any evaluation.

**Privacy**

- **FR-029**: System MUST NOT expose any individual person's photographs or log data through this feature; correction analysis MUST operate on aggregated or de-identified data.

### Key Entities

- **Reference item**: one photograph with its true composition — each food and its weighed mass — plus category and difficulty. Never used to inform instructions.
- **Evaluation run**: one scoring of one configuration over the reference set, holding per-item results, aggregate measures, cost, duration, and the configuration and instruction versions used.
- **Accuracy measure**: one tracked number — identification accuracy, energy error, portion error, matching accuracy — with its central figure and spread.
- **Baseline**: the accuracy measures currently in force, against which a proposed change is compared.
- **Correction summary**: aggregated real-world corrections grouped by kind, food, and configuration version, carrying no individual person's identity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A reference set of at least 500 weighed meal photographs exists, with per-food weights rather than totals alone.
- **SC-002**: Zero reference photographs or true values appear in estimation instructions, verified by an automated check rather than by review.
- **SC-003**: An evaluation run over the full reference set completes without manual intervention and reports identification accuracy, energy error, portion error, cost, and duration.
- **SC-004**: Identification can be scored with zero writes to any person's meal data, demonstrated over the full set.
- **SC-005**: A deliberately worsened change is blocked by the gate in 100% of attempts, with the worsened measure named.
- **SC-006**: A neutral change passes the gate without manual intervention.
- **SC-007**: Every evaluation result names a specific pinned configuration version — zero results attributed to a floating version.
- **SC-008**: Repeat runs of an identical configuration report their variance, and a difference within that variance is never reported as an improvement.
- **SC-009**: Results are broken down by at least five food categories and at least three difficulty levels.
- **SC-010**: The current energy error and correction rate can be stated at any time against the PRD targets of 22% and 30% respectively.
- **SC-011**: Zero individual persons' photographs or log entries are exposed through this feature.

## Assumptions

- **Building the reference set is manual, slow, and the critical path.** Five hundred meals photographed and weighed food-by-food is substantial physical work, and it cannot be shortcut by using estimates as truth. **This is the largest risk to this feature and should start before the surrounding code.**
- **The reference set is not the product's data.** It is created for this purpose, not harvested from users' logs, which avoids both the privacy problem and the circularity of scoring estimates against estimates.
- **Reasonable defaults chosen where the PRD is silent**: at least 500 reference items; regression tolerance of one percentage point on identification accuracy and one point of energy error; runs triggered on any change to instructions, configuration, or matching.
- **"Correctly identified" needs a stated rule.** Whether "grilled chicken" counts as matching "chicken breast, grilled" is a judgement that must be written down before scoring, or the accuracy figure means nothing. **This rule is not yet defined and must be settled before the first run.**
- **Consumers of this feature are the team.** No user-facing surface. Whether it is a command-line tool, a scheduled job, or a dashboard is an implementation decision.
- **This feature answers PRD §9 open question 2** — which model configuration to pin — rather than depending on its answer. It must be usable before that question is settled.
- **Correction analysis depends on real usage existing.** Until the product has users, only the curated reference set is available, and stories 1 to 4 must be fully useful without story 5.
- **Depends on** `005-analysis-pipeline` for separately invocable stages and recorded runs, and on `006-meal-confirmation` for captured corrections. The stage-isolation requirement in `005` exists precisely to serve this feature.
