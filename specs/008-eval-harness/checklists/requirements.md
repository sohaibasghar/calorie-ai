# Specification Quality Checklist: Evaluation Harness — Measuring Estimate Accuracy

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-07-28
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

**"Focused on user value" needs qualifying for this feature.** Its users are the team, not the people eating the food. That does not make it internal tooling dressed up as a feature: the accuracy claims made to people in `006-meal-confirmation` and the target in PRD §1 are unverifiable assertions without it, so its value is ultimately the honesty of a user-facing claim. The PRD is explicit that it should be treated as a first-class feature, and this spec follows that.

**⚠ The largest risk is physical, not technical.** SC-001 requires at least 500 meal photographs with per-food weighed masses. That is substantial manual work — cooking, weighing each component, photographing — and it cannot be shortcut by using estimates as truth without making the whole measurement circular. **This work should start before the surrounding code**, or the harness will be finished and idle. It is the critical path for every accuracy claim the product makes.

**⚠ One definition is missing and must be settled before the first run.** FR-006 scores "food-identification accuracy", but whether "grilled chicken" counts as matching "chicken breast, grilled" is a judgement that has to be written down first. Without that rule the accuracy figure is not comparable between runs and means nothing. Flagged in the spec's Assumptions; it is a small decision with a large effect on every number this feature produces.

**Deliberate judgement calls:**

- **The leak check is a requirement, not a convention** (FR-004, SC-002). A held-out set that reaches the estimation instructions stops measuring accuracy and starts measuring memorisation, and it would do so while every number looked better. Requiring an automated check rather than reviewer discipline is the only version of this that survives contact with a deadline.
- **Run-to-run variance must be reported** (FR-011, SC-008). Without it, noise from a non-deterministic provider gets celebrated as an improvement — a specific and very common way accuracy programmes fool themselves.
- **The gate requires an explicit recorded override** (FR-018) rather than being bypassable. Measurement that gates nothing is ignored within a month.
- **The reference set is created, not harvested from users' logs** (Assumptions). This avoids both the privacy problem and the circularity of scoring estimates against estimates.
- **FR-029 forbids exposing any individual's photographs or log data**, since this is the one feature whose natural implementation would otherwise read across everybody's meals.

**Sequencing note:** this feature answers PRD §9 open question 2 (which model to pin) rather than depending on its answer, so it must be usable before that question is settled. Story 5 depends on real usage existing; stories 1 to 4 must be fully useful without it.
