# Specification Quality Checklist: Body Metrics — Weight, Height, and Derived Figures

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

**One named formula appears in the spec** — Mifflin-St Jeor, in Assumptions. It is named because PRD §2 names it, because different formulas give materially different numbers, and because SC-001 ("matches hand calculation from the stated formula") is untestable without knowing which formula. This is a product decision about what number a person is shown, not an implementation choice.

**Why planning is a separate feature.** This one records measurements and computes arithmetic, and FR-027 forbids it from producing any target, recommendation, or projection. That means it can be built and shipped with no possibility of emitting an unsafe recommendation, because it emits none. Every safety constraint lives in `010-weight-planning`.

**Deliberate judgement calls:**

- **The trend is a requirement, not a presentation choice** (FR-008 to FR-012, SC-002). Body weight swings one to two kilograms daily from water and food in transit, so a raw chart actively invites people to react to noise. Showing a smoothed trend is what makes the history honest. SC-002 tests the property (a 2 kg outlier moves the trend under 0.5 kg) rather than prescribing a smoothing method.
- **Derived expenditure follows the trend, not the latest reading** (FR-020). Otherwise a plan built on it in `010` would move with water weight.
- **Unit conversion changes the display only** (FR-006, SC-004). Rescaling stored history on a unit change is a silent, unrecoverable data corruption.
- **No default is ever substituted for a missing input** (FR-022, SC-006). A defaulted height or age produces a confidently wrong expenditure figure, which `010` would then build a plan on.

**Two populations needing care, both specified rather than left implicit:**

- **Under-18s may use this feature** — recording weight is not a restriction behaviour, and only planning is age-gated. The consequence is that FR-024 must prevent the adult healthy range being shown as applying to them, since under-18 body mass index is read against age-specific charts.
- **Pregnancy and breastfeeding suppress healthy-range comparison** (FR-025), because expected weight gain makes that framing wrong. It is the same self-declared flag that disables deficit planning in `010`.

**The sex input is handled explicitly and imperfectly.** The formula distinguishes two values. The spec requires the person be able to state which value to calculate with, separately from how they identify, and requires the product to explain why it asks (FR-013, FR-014). This is a limitation of the population formula, and the spec says so rather than implying the two values are exhaustive of people.

**Known limitations:** no body composition (body mass index ignores it entirely), and no scale, wearable, or health-platform import — every reading is entered by hand.

**Known source gap:** PRD v1 §5.2, cited by PRD v2 §8 as the data-model source, is absent from this repository. Entities are derived from v2 alone.
