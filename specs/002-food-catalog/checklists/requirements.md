# Specification Quality Checklist: Food Catalog — Search and Exact-Value Entry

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

**⚠ This feature is blocked on an unanswered product decision.**

PRD §9 open question 1 — the primary nutrition data source, a licensed provider versus a public dataset with manual regional curation — is unresolved, and the PRD itself names this feature as what it blocks. The spec is written to be independent of the answer: the decision changes coverage, licensing cost, and ingestion effort, not any specified behaviour. **It must be answered before implementation starts**, because SC-001 (intended food in the top five for 90 of 100 common foods) is a property of the data as much as of the search.

This was documented as an assumption rather than marked `[NEEDS CLARIFICATION]` because no requirement in the spec changes based on the answer. That judgement should be revisited if planning finds otherwise.

**The barcode cut concentrates risk here.** With scanning removed from the product, this feature is the only exact-value path. Its search quality is the product's trust foundation rather than a convenience. SC-001 and SC-003 are therefore the most consequential criteria in the whole feature set before photo analysis exists, and a failure here cannot be compensated for downstream.

**Deliberate judgement calls:**

- **Unknown macronutrients are never recorded as zero** (FR-017, SC-006). Treating unknown as zero silently corrupts every total that includes it, which would undermine `003-daily-log` and `007-stats-dashboard` invisibly.
- **Entries store a copy of the nutrition values used** (FR-015). Without this, a catalog correction would retroactively rewrite a person's history.
- **Custom foods are private and unshared.** Sharing would need moderation to avoid propagating bad nutrition data, which is disproportionate at this stage.

**Known limitation:** volume-based amounts are supported only via named portions carrying a weight, because converting volume to weight needs a density the catalog does not hold.
