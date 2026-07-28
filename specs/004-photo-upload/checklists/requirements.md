# Specification Quality Checklist: Photo Capture and Upload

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

**One phrasing judgement:** FR-011 to FR-013 describe where authorisation and credentials must and must not live. That reads as architectural, but it is a security property a person is entitled to — an app carrying a storage credential can have it extracted from the distributed package and the storage drained. It is stated as a requirement with a verifiable criterion (SC-008: inspect the built artefact) rather than left to planning, because it is the kind of requirement that quietly does not happen.

**Deliberate judgement calls:**

- **This feature produces no estimate** (FR-021). Separating capture from analysis means a failing analysis provider cannot block capture work, and a capture defect can be diagnosed without any estimation logic involved. The expected state of this feature shipped alone is a meal that stays pending — which is why SC-005's timeout requirement is part of *this* feature, not the next one.
- **Offline capture is unsupported** (FR-020), consistent with the PRD's offline cut. A person photographing a meal in a restaurant with no signal cannot log it. This is a genuine product limitation worth measuring rather than a defect.
- **No deduplication of identical photographs**, because a person may genuinely eat the same meal twice.

**Gaps that block a public launch and are deliberately not specified here:**

- **Photograph retention period is undefined**, and a person cannot delete a photograph. Both matter for data-protection compliance, and photographs of meals are more identifying than they first appear (faces, locations, companions). This should be settled before launch and is flagged in the spec's Assumptions.

**Known deferral:** depth or volume capture, which would materially improve portion estimation, is deferred by PRD §9 open question 6 and excluded here.
