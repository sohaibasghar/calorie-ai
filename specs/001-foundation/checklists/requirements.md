# Specification Quality Checklist: Foundation — Account Access and App Shell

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

**Deliberate judgement calls, recorded rather than hidden:**

- **"Google account" is named.** This is a product decision about which sign-in route a person is offered, not an implementation choice, so it belongs in the spec. The mechanism by which the identity is verified is left to planning.
- **Session lifetimes (15 minutes / 30 days) are named in Assumptions.** These are user-visible behavioural parameters, not implementation details, and stating them makes FR-012 and FR-013 testable. The mechanism of renewal is not specified.
- **Scope boundary FR-032 is a requirement, not commentary.** M0 is where solo projects stall by polishing infrastructure. The exclusion of all food and nutrition capability is stated as an enforceable requirement so that scope creep is a specification violation.

## Clarification session 2026-07-28

Five questions asked and answered. The spec grew from 27 requirements to 32 and from 9 success criteria to 12. Summary of what changed and what it costs:

- **Email verification removed entirely** (FR-005, FR-006). No verification message, link, or verified state. Accepted: unowned addresses can be registered, and a mistyped address makes an account permanently unrecoverable since reset is the only recovery route.
- **Identities are never linked** (FR-007, FR-008). One person, one identity, permanently; the wrong route is refused with a message naming the right one. Accepted: registering an address you do not own permanently blocks its true owner from Google sign-in.
- **Sign-up discloses that an address is registered** (FR-009); non-disclosure kept strict on password reset (FR-010). This resolved a genuine contradiction — with immediate access and no verification step, a successful and a blocked sign-up are inherently distinguishable, so the original universal non-disclosure requirement was unenforceable rather than merely inconvenient. **Rate limiting added as requirements FR-030 and FR-031**, having previously existed only as an edge-case aside.
- **No accessibility baseline** (recorded as an exclusion in Assumptions). Recorded rather than omitted because the shared component set built here is inherited by every screen in 002–010, so a baseline added later means revisiting all of them; and because store expectations and accessibility legislation in some jurisdictions may make this launch-blocking.
- **Account deletion stays out of M0** (recorded as an affirmed exclusion). Accepted: data-protection expectations unmet, squatted addresses stay blocked indefinitely with no release mechanism, and the erasure path will need writing across 002, 003, 004, and 009 rather than across the three record types that exist today.

**PRD divergence created by this session — since reconciled.** PRD §7 listed an email verification flow and a verify-email screen. Closed in commit `0811660`, which updated the scope lists and added a clarification note naming this spec as authoritative.

## Scope addition 2026-07-28 — light/dark appearance

Added after planning, at the owner's request: User Story 6 (P3), FR-030 – FR-034, SC-013 – SC-016, one entity, and six edge cases. Spec now has 6 stories, 37 requirements, 16 success criteria.

Partly anticipated already — constitution II names "theme" as permitted client state and PRD §7 listed design tokens in M0 — so what is genuinely new is the **switching** and the **persistence**.

Three judgement calls, all recorded in the plan rather than left implicit:

- **The token architecture is not P3 even though the toggle is.** Every component in this release consumes it, so it is ordered before the component set; building components first means rebuilding them.
- **Per-device, not per-account.** No column, no endpoint, no sync. Matches how the OS setting behaves. Accepted cost: a new device starts at follow-device rather than inheriting. Reversible later — a `users` column plus a `PATCH /users/me` field.
- **Components may not branch on the appearance.** This drove a constitution amendment (XVI, version 2.4.0): tokens are now two-layered, the light-to-dark mapping lives in exactly one file, and navigation-library and OS-owned surfaces must be driven from the same roles. The previous wording banned raw hex but permitted `isDark ? a : b` inside a component, which is how half-themed chrome ships and what would have made SC-013 unverifiable by inspection.

No new dependency: NativeWind, MMKV, and Zustand are all already in this feature for other reasons.

**Gaps that block a public launch and are deliberately not in scope here:**

- No account deletion (FR set is silent). Data-protection expectations make this necessary before launch.
- No session-management surface — a person cannot revoke another device's session.

**Pre-implementation dependencies that do not exist yet:**

- A staging environment reachable from a physical device.
- A working outbound email path for verification and password reset.

Both are required by SC-001 and Story 1; neither is in place today.

**Known source gap:** PRD v1 is absent from this repository despite PRD v2 §1 declaring several of its sections still authoritative. This spec is derived from v2 alone and must be reconciled if v1 surfaces.
