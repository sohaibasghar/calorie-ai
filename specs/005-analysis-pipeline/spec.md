# Feature Specification: Analysis Pipeline — Detect, Resolve, Calculate

**Feature Branch**: `005-analysis-pipeline`
**Created**: 2026-07-28
**Status**: Draft
**Input**: Derived from `docs/calorie-tracker-prd-v2.md` §1, §6, §8; constitution III, VIII, X, XI

## Overview

Turning a photographed meal into a nutrition estimate. This is entirely a server-side capability: it takes a meal awaiting analysis and produces a list of identified foods with estimated amounts, computed nutrition values, and an honest confidence for each.

The rule that governs this whole feature: **automated image interpretation identifies and describes food; it never produces a nutrition number.** Every number comes from arithmetic applied to a catalog nutrition record. Numbers that are generated rather than computed cannot be reproduced, grounded, or measured for accuracy, which would make the accuracy programme in `008-eval-harness` impossible.

There is no user interface in this feature. The person's experience of correcting the result is `006-meal-confirmation`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A photographed meal becomes an estimate (Priority: P1)

A meal awaiting analysis is processed: the foods in the photograph are identified, portions are estimated, each is matched to a catalog nutrition record, and the resulting energy and macronutrients are computed and attached to the meal.

**Why this priority**: This is the feature. Nothing else here has value without it.

**Independent Test**: Submit a photograph of a known, weighed meal and confirm the produced estimate names the right foods and that its numbers equal the matched catalog values scaled by the estimated amounts, verified by hand.

**Acceptance Scenarios**:

1. **Given** a meal awaiting analysis, **When** analysis runs, **Then** the meal holds a list of identified food items, each with an estimated amount, a matched nutrition record, computed values, and a confidence.
2. **Given** an identified food and an estimated amount, **When** its values are computed, **Then** they equal the matched record's values scaled by that amount, and are reproducible from the stored inputs alone.
3. **Given** an analysed meal, **When** its total is computed, **Then** it equals the sum of its items.
4. **Given** the same photograph submitted twice with identical configuration, **When** both are analysed, **Then** the computed arithmetic is identical for identical identified inputs.
5. **Given** an analysed meal, **When** the result is stored, **Then** every number in it can be traced to a nutrition record and an amount, and no number originates from generated text.
6. **Given** an analysed meal, **When** it is delivered, **Then** each item carries alternative candidate foods so a person can choose a different match without re-analysing.

---

### User Story 2 - Every result carries an honest confidence (Priority: P1)

Each identified item, and the meal as a whole, carries a confidence that reflects genuine uncertainty — in what the food is, and in how much of it there was.

**Why this priority**: Equal first priority. The constitution forbids presenting an estimate as though it were exact, and the product's credibility depends on the first obviously-wrong estimate having been labelled uncertain. A pipeline that produces numbers without confidence cannot satisfy that downstream.

**Independent Test**: Analyse a set of easy and deliberately hard photographs and confirm confidence is systematically lower on the hard set.

**Acceptance Scenarios**:

1. **Given** an identified item, **When** it is stored, **Then** it carries a confidence covering both identification and amount.
2. **Given** a photograph where a food is partly hidden, ambiguous, or without a size reference, **When** it is analysed, **Then** the affected item's confidence is lower than for a clearly visible, unambiguous food.
3. **Given** an analysed meal, **When** its overall confidence is derived, **Then** it reflects its least certain contributing items rather than an average that hides them.
4. **Given** an item whose confidence falls below a defined threshold, **When** the result is delivered, **Then** it is marked as needing the person's attention.

---

### User Story 3 - Failure is a state, not a hang (Priority: P1)

When the photograph cannot be interpreted, no food is found, no nutrition match exists, or the provider is unavailable, the meal reaches a definite, explainable, retryable state.

**Why this priority**: Equal first priority. A meal that stays pending forever is the worst outcome in the product — worse than a wrong estimate, because the person cannot act on it. The constitution requires every pending state to have a timeout to a recoverable state.

**Independent Test**: Submit a photograph containing no food, and separately simulate provider unavailability, and confirm each produces a distinct terminal state with an appropriate next step.

**Acceptance Scenarios**:

1. **Given** a photograph in which no food is identified, **When** analysis completes, **Then** the meal reaches a terminal state saying so, and the person is directed to the exact-value logging path rather than shown an empty estimate.
2. **Given** an identified food with no acceptable nutrition match, **When** the item is resolved, **Then** the item is retained as identified-but-unmatched with no invented values, and the rest of the meal still resolves.
3. **Given** an unavailable or failing interpretation provider, **When** analysis is attempted, **Then** it is retried a bounded number of times and then reaches a failed state offering a retry.
4. **Given** an interpretation response that does not conform to the required structure, **When** it is received, **Then** it is treated as a failed run and no part of it is used.
5. **Given** any analysis in progress, **When** a defined time limit passes, **Then** it reaches a terminal state; no analysis remains in progress indefinitely.
6. **Given** a retried analysis, **When** it succeeds, **Then** the meal holds one result, not one per attempt.

---

### User Story 4 - Every run is recorded for accuracy work (Priority: P2)

Each analysis records what was asked, what came back, which configuration produced it, how long it took, and what it cost — so accuracy can later be attributed and improved.

**Why this priority**: This is what makes `008-eval-harness` possible and what makes an accuracy regression attributable rather than mysterious. P2 because the estimate is deliverable without it, but the product's accuracy will never improve without it.

**Independent Test**: Run an analysis and confirm a record exists holding the request, the response, the configuration identifier, the duration, and the cost.

**Acceptance Scenarios**:

1. **Given** an analysis run, **When** it completes or fails, **Then** a record exists holding its inputs, its raw response, its duration, and its cost.
2. **Given** an analysis run, **When** its record is written, **Then** it names the exact interpretation configuration used, including a specific pinned version rather than a floating "latest".
3. **Given** an analysis run, **When** its record is written, **Then** it names the exact version of the instruction set used.
4. **Given** a change of configuration, **When** later runs occur, **Then** their records distinguish them from earlier runs.

---

### Edge Cases

- **A photograph containing many foods**: all are identified up to a defined limit, and exceeding the limit is reported rather than silently truncating.
- **A photograph of a drink, of packaging, or of a person**: no food is identified, and the no-food terminal state results.
- **An identified food that matches several catalog records equally well**: the best is chosen, and the others are offered as alternatives with their own values.
- **An identified food whose match is poor**: it is retained as unmatched rather than force-fitted to a distant record, because a wrong match produces a confidently wrong number.
- **A structurally valid response containing implausible content** — a negative amount, a 5-kilogram portion, a food that is not food: it is rejected or clamped by explicit rule, never stored as-is.
- **The same meal submitted for analysis twice concurrently**: exactly one result is produced.
- **A catalog record is updated after a meal was analysed**: the meal keeps the values it was computed with.
- **The interpretation provider returns a response conforming to the schema but describing nothing in the photograph**: this is indistinguishable from a genuine result at the structural level, which is precisely why confidence and the correction path exist; it is not detectable here.
- **A meal whose photograph is no longer retrievable**: analysis fails with a distinct state rather than an obscure error.
- **Provider cost or rate limits are exhausted**: analysis fails in a state that is distinguishable from a bad photograph, so the operational cause is not misdiagnosed as a product defect.

## Requirements *(mandatory)*

### Functional Requirements

**The rule about numbers**

- **FR-001**: System MUST obtain from automated image interpretation only descriptive output: food identity, preparation, estimated size or mass, confidence, and alternative candidates.
- **FR-002**: System MUST NOT accept any energy or macronutrient value produced by automated text generation, on any code path.
- **FR-003**: System MUST compute every energy and macronutrient value by proportional arithmetic from a catalog nutrition record and an amount.
- **FR-004**: System MUST store, with each analysed item, the nutrition record and amount used, such that its values can be recomputed exactly from what was stored.

**Stages**

- **FR-005**: System MUST perform analysis as four separately invocable stages — identify, match to nutrition records, compute values, and persist — each able to run against fixed inputs without the others.
- **FR-006**: System MUST make the identify stage runnable in isolation against a set of photographs without requiring the persistence stage, so identification accuracy can be measured on its own.

**Structure and validation of interpretation output**

- **FR-007**: System MUST require interpretation output in a defined structure and MUST additionally validate the received output against that structure before any of it is used.
- **FR-008**: System MUST treat a response that fails validation as a failed run and MUST NOT use any part of it.
- **FR-009**: System MUST reject or explicitly clamp values that are structurally valid but implausible, by stated rule.

**Matching**

- **FR-010**: System MUST match each identified food to the best available catalog nutrition record and MUST record how good that match was.
- **FR-011**: System MUST retain an identified food with no acceptable match as unmatched, with no substituted values, and MUST continue resolving the remaining items.
- **FR-012**: System MUST provide alternative candidate matches per item so a correction can be made without re-analysing.

**Confidence**

- **FR-013**: System MUST assign each item a confidence reflecting uncertainty in both identification and amount.
- **FR-014**: System MUST derive the meal's overall confidence such that it reflects its least certain items rather than concealing them in an average.
- **FR-015**: System MUST mark items below a defined confidence threshold as requiring the person's attention.

**States and failure**

- **FR-016**: System MUST bring every analysis to one of a defined set of terminal states: analysed, no food found, or failed.
- **FR-017**: System MUST enforce a time limit after which an in-progress analysis reaches a terminal state.
- **FR-018**: System MUST retry a transient provider failure a bounded number of times before failing.
- **FR-019**: System MUST distinguish a failure caused by the photograph from one caused by provider unavailability or exhausted capacity.
- **FR-020**: System MUST produce exactly one result per meal regardless of retries or concurrent submissions.
- **FR-021**: System MUST direct a no-food-found outcome toward the exact-value logging path rather than presenting an empty estimate.

**Recording**

- **FR-022**: System MUST record, for every run, its inputs, its raw response, its duration, its cost, and its outcome.
- **FR-023**: System MUST record the exact pinned interpretation configuration version used, and MUST NOT resolve that configuration implicitly to a latest available version.
- **FR-024**: System MUST record the exact version of the instruction set used.

**Security**

- **FR-025**: System MUST NOT send to any external provider a photograph location supplied by the device; it MUST use only a location it established itself for that person's photograph.
- **FR-026**: System MUST keep all provider credentials server-side.

### Key Entities

- **Analysis run**: one attempt to interpret one photograph. Holds the meal, the configuration and instruction versions used, the raw request and response, duration, cost, and outcome.
- **Identified item**: one food the interpretation reported in a photograph. Holds identity, preparation, estimated amount, confidence, and alternative candidates.
- **Resolved item**: an identified item joined to a catalog nutrition record, with match quality, the amount used, the values computed from it, and a copy of the record's values as at that moment.
- **Meal estimate**: the collection of resolved items for one meal, its total, its overall confidence, and its terminal state.
- **Instruction set version**: the identified, versioned text used to obtain interpretation output, recorded with every run.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero nutrition values in stored results originate from generated text — verified by recomputing every stored value from its recorded nutrition record and amount and finding exact agreement.
- **SC-002**: Mean absolute percentage error on energy is at or below 22% against a held-out set of scale-weighed meal photographs.
- **SC-003**: Every analysis reaches a terminal state within its time limit. Zero analyses remain in progress indefinitely.
- **SC-004**: Every run has a record naming a specific pinned configuration version. Zero runs record a floating version.
- **SC-005**: Every structurally invalid response results in a failed run with no partial data stored — zero cases of partial use.
- **SC-006**: A photograph containing no food produces the no-food state and never an estimate of zero or an empty item list presented as a result, across a sample of 50 such photographs.
- **SC-007**: An identified food with no acceptable match is retained as unmatched in 100% of cases, with zero substituted values.
- **SC-008**: Confidence is measurably lower on a deliberately hard photograph set than on an easy set, by a margin large enough to be useful for the attention threshold.
- **SC-009**: The identify stage can be run against a set of photographs and scored without any persistence, demonstrated by running it against 100 labelled photographs.
- **SC-010**: Repeat analysis of identical identified inputs produces identical computed arithmetic in 100% of cases.
- **SC-011**: The median time from a meal being submitted to a terminal state is under 8 seconds.

## Assumptions

- **The interpretation model to pin is not yet decided.** PRD §9 open question 2 leaves both the choice and the budget for choosing it open. This spec is written to be independent of that choice; the decision affects accuracy and cost, not behaviour. It must be answered before implementation, and `008-eval-harness` is how it should be answered.
- **The nutrition source is the same one chosen for `002-food-catalog`**, and this feature is equally blocked on PRD §9 open question 1. Matching quality is bounded by catalog coverage.
- **Reasonable defaults chosen where the PRD is silent**: at most 12 identified items per photograph; a 60-second analysis time limit; at most 3 retries on transient failure; 3 alternative candidates per item.
- **The accuracy target is 22% mean absolute percentage error on energy and at most a 30% correction rate**, taken from PRD §1. These are product targets, not this feature's acceptance gate on day one; `008-eval-harness` is what measures progress toward them.
- **Confidence is not calibrated in this feature.** It must be monotonic — lower where uncertainty is genuinely higher — but proving it corresponds to real error rates requires the eval harness and is deferred to it.
- **No user-facing output.** Everything the person sees about an estimate, including correcting it, is `006-meal-confirmation`.
- **No learning from corrections in this feature.** Corrections are captured in `006` and consumed by `008`; this feature does not adapt its own behaviour.
- **Known limitation, restated from PRD §1**: hidden oils, unrecoverable depth, and density variation by preparation put a hard floor on single-photograph accuracy. Expert human estimation lands at ±20–25%. No amount of work in this feature escapes that, which is why the correction path is mandatory rather than optional.
- **Depends on** `002-food-catalog` for nutrition records and `004-photo-upload` for meals to analyse.
