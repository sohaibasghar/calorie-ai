# Specification Quality Checklist: Meal Confirmation — Review and Correct an Estimate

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

**This is where the product's honesty requirement is either met or broken.** FR-001, FR-002 and SC-001 are the enforceable form of it: no photograph-derived value may appear without a visible confidence state, and none may be presented in a way implying exactness. It is stated as a zero-tolerance criterion because a single screen showing a bare number undoes the effort everywhere else.

**Four user stories share P1, which is unusual and deliberate.** Honest presentation, portion correction, food correction, and confirmation are not independently shippable in a meaningful sense — an estimate you cannot correct is worse than no estimate, and a correction you cannot save is pointless. Story 5 (correction capture) is the only genuinely deferrable part, and it is P2 specifically so that it cannot delay the interface it observes.

**Deliberate judgement calls:**

- **Confidence is presented as named states, not a percentage.** A number like "73% confident" invites false precision about the precision itself. Recorded in Assumptions as a product decision open to revision.
- **Local portion arithmetic is permitted for immediacy, but the authoritative recomputation always prevails** (FR-011, SC-004). The immediate feedback is a responsiveness requirement; the authoritative value is a correctness requirement. Specifying both, and specifying which wins, prevents the mismatch being resolved arbitrarily.
- **An estimated entry stays marked as estimated even when every item was corrected** (FR-016, SC-005). Tempting to clear the marker once a person has fixed everything, but a corrected estimate is still not a weighed measurement, and the accuracy programme depends on the distinction holding.
- **Correction records are not user-visible** (FR-026). They exist to measure accuracy, not to give a person an audit trail.
- **Unsaved corrections may be lost on force-quit**, stated in Assumptions rather than silently assumed. The meal itself is never lost.

**Copy requirement FR-027 is verifiable** via SC-011 as a review of every string. It is in this feature because a confirmation screen showing a low total is exactly where congratulatory language is most tempting and most harmful.

**SC-012 (correction rate at or below 30%) is a tracked product target from PRD §1, not a gate on this feature** — it depends on estimate quality, which this feature does not control.
