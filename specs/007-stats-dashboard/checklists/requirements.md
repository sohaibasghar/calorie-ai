# Specification Quality Checklist: Statistics Dashboard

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

**The two requirements most likely to be got wrong silently:**

1. **Bucketing by the stored local day** (FR-002, SC-001). Recomputing the day at view time is the same defect specified against in `003-daily-log`, and it reappears here because aggregation is where it does the most damage — a whole month of totals shifted by one day for anyone not at the reference timezone, with no error raised. SC-001 tests across at least three timezones and a daylight-saving transition.
2. **Averaging over days with data only, and saying how many** (FR-006, SC-003). An average silently computed over three logged days out of seven is worse than no average, because a person will act on it. Stating the day count is the whole mitigation for the limitation below.

**Deliberate judgement calls:**

- **Historical target comparison uses the target in force on each day** (FR-013, SC-009), not the current one. Otherwise changing a goal retroactively rewrites how every past day appears to have gone.
- **The exact-versus-estimated split is a first-class requirement** (FR-017), not a detail. A month resting wholly on photograph estimates supports a different conclusion than one resting on weighed entries, and a person drawing conclusions is entitled to know which they have.
- **No insights, predictions, or extrapolation.** Any "you will reach X by Y" is planning, and planning is where the safety rails live — it belongs in `010-weight-planning` and must not leak into a statistics screen that has none.
- **No comparison against other people and no social features**, deliberately, in a product domain where comparison is harmful.

**Known limitation, restated:** a partially logged day is indistinguishable from a day of genuinely low intake. The product cannot tell them apart without asking a person to declare a day complete, which was judged not worth the friction. The mitigation is FR-006's day count rather than a claim of completeness.

**Unresolved product decision, non-blocking:** PRD §9 open question 3 (charting approach) affects visual quality and effort, not any behaviour specified here.

**Dependency note:** targets come from `010-weight-planning`, which ships later. FR-012 therefore requires the comparison to be omitted when no target exists — this feature must be fully useful with no target set.
