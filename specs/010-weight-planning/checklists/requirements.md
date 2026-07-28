# Specification Quality Checklist: Weight Planning and Safety Rails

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

**This is the feature that can cause physical harm, and the checklist should not pretend otherwise.** Every requirement in the safety section is a refusal: the product declines to produce a target rather than complying with a request for an aggressive one. The people most motivated to seek an extreme target are precisely those most endangered by receiving one, so "the user asked for it" is not a justification anywhere in this feature.

**Numeric thresholds appear in the requirements** — 1200, 1500, 25%, 1% per week, body mass index 18.5, age 18. These are not implementation details and they are not this spec's invention: they are taken verbatim from PRD §1 and the project's governing principles. They are restated here because this is the only feature capable of violating them, and a requirement that cannot be checked against a number cannot be tested.

**FR-010 to FR-013 are the structural safety requirements**, and they are the ones most likely to be quietly dropped as redundant:

- **Two independent enforcement points** — where a plan is produced and again before it is displayed. Single-point enforcement is one defect away from harming somebody. FR-011 requires the display side to refuse an unsafe plan whatever its origin, and to record the refusal as a defect signal rather than swallowing it.
- **One shared set of test cases applied identically to both points** (FR-012, SC-002). Two implementations of the same rules drift; the shared cases are what makes drift a test failure instead of a silent divergence.
- **Changing any constraint requires an amendment to the governing principles** (FR-013), not a configuration change and not a task-level decision. This exists because the realistic way these limits erode is somebody loosening one to satisfy a feature request.

**Deliberate judgement calls:**

- **The binding floor is the greater of the absolute floor and the person's resting expenditure.** For a large person whose resting expenditure exceeds 1500, the absolute floor is not the operative constraint — an edge case that is easy to implement backwards.
- **An excessive pace is reduced, not rejected** (FR-008). A refusal invites the person to retry with slightly less extreme input until it is accepted; silently capping and *explaining the cap* is both safer and more honest.
- **Paces are named options rather than a free-entry rate** (Assumptions), making an extreme request harder to express in the first place.
- **No dietary advice at all.** An energy target and nothing about what to eat, keeping the product clear of clinical claims (FR-030).

**⚠ Residual risk, stated plainly:** the product does not attempt to detect disordered eating. The constraints prevent it from *recommending* harm; they cannot prevent a person from using an accurate logging tool harmfully. Signposting to support resources is worth considering and is deliberately not specified here. **Age is self-declared and trivially falsifiable**, so the 18+ gate reduces rather than eliminates under-18 access to planning — stronger verification was judged disproportionate and privacy-costly for this product, and that judgement should be revisited before any public launch.

**SC-001 and SC-013 are the two criteria that matter most**: an exhaustive sweep of goal, pace, and body-metric combinations producing zero breaches, and every constraint covered by a test that fails if the constraint is weakened.
