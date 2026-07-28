# Phase 1 Data Model: Foundation

**Feature**: `001-foundation` | **Date**: 2026-07-28

Three tables. Entities are derived from the spec's Key Entities section, amended by the 2026-07-28 clarifications: there is **no verified state** on a user, and **a person holds exactly one identity, permanently**.

All entities live in `backend/src/database/entities/` and extend `base.entity.ts`, which supplies `id` (uuid), `created_at`, and `updated_at` — so those three columns are not repeated per table and every table carries the same audit shape. Services inject their repositories directly with `@InjectRepository`; there is no repository port, because a port over a single database is indirection without a payoff (constitution 3.1.0, Principle VIII).

Column names are snake_case, set explicitly on each `@Column`. Getting this wrong is not cosmetic: the generated `CHECK` constraint below references column names literally, and a camelCase/snake_case mismatch produces SQL that fails at `CREATE TABLE`.

---

## Inherited from `base.entity.ts`

Every table below carries these three columns from `BaseEntity` rather than
declaring them itself:

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `uuid_generate_v4()` | `@PrimaryGeneratedColumn('uuid')`. The uuid-ossp extension is enabled by the first migration — see the note at the end on why this beat `gen_random_uuid()` |
| `created_at` | `timestamptz` | not null, default now | |
| `updated_at` | `timestamptz` | not null, default now | On every table, including insert-and-revoke ones like `sessions`: a uniform audit shape is worth more than a saved column |

## users

The person. One row per account.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `email` | `varchar(320)` | not null, **unique on `lower(email)`** | Stored lower-cased. The uniqueness is a functional index, hand-added in the migration |
| `display_name` | `varchar(80)` | nullable | Optional, user-editable (FR-027) |

**Deliberately absent**: any `email_verified` / `verified_at` column. FR-005 forbids a verified state, and leaving a nullable column "for later" would invite code to branch on it.

**Email uniqueness is the load-bearing constraint here.** FR-009 (sign-up says an address is already registered) and FR-008 (Google sign-in on a known address is refused) both depend on exactly one account per address. Enforce it in the database, not only in application code, or a concurrent double sign-up creates two accounts for one address and both requirements silently break.

Comparison must be case-insensitive: `Alice@x.com` and `alice@x.com` are the same address. **As built**, this is `CREATE UNIQUE INDEX uq_users_email_lower ON users (lower(email))`, added by hand in the migration and marked `HAND-ADDED`, because TypeORM cannot express a functional index through a decorator. `citext` was the alternative and was not used.

This index went missing twice during implementation — once when the `@Index` decorator was removed in favour of the functional version, and once when a scripted edit failed to match the regenerated migration's formatting. Both times the schema created cleanly and accepted `Alice@x.com` and `alice@x.com` side by side. If this migration is ever regenerated, **verify the index exists in the database**, not merely in the file.

---

## auth_identities

How a person proves who they are. **Exactly one row per user** in this feature — enforced, not merely expected, because FR-007 forbids linking and an unenforced invariant is one bug away from being false.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `user_id` | `uuid` | FK → `users.id`, **unique**, on delete cascade | Unique is what forbids a second identity |
| `provider` | `varchar(20)` | not null | `password` \| `google` |
| `password_hash` | `text` | nullable | Present only when `provider = 'password'` |
| `provider_subject` | `varchar(255)` | nullable, unique with `provider` | Google's stable subject claim; not the email |

**Constraints worth writing explicitly:**

- `UNIQUE (user_id)` — one identity per person (FR-007).
- `UNIQUE (provider, provider_subject)` where subject is not null — one account per Google subject.
- A check that `password_hash` is non-null exactly when `provider = 'password'`, and `provider_subject` is non-null exactly when `provider = 'google'`. Without it, a half-populated row is representable.

**Why `provider_subject` and not just the email**: Google's subject is stable; a person's Google email can change. Keying on the subject means a renamed Google account still reaches the same app account.

**The refusal path (FR-008)** reads: given a verified email from a Google token, look up `users.email`; if a row exists and its identity's provider is `password`, refuse with a distinct code. It never writes.

---

## sessions

One row per issued refresh token. Rotated on every use, stored hashed.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `user_id` | `uuid` | FK → `users.id`, on delete cascade, indexed | |
| `token_hash` | `char(64)` | **unique**, not null | SHA-256 of the opaque token; never the token itself |
| `expires_at` | `timestamptz` | not null, indexed | ~30 days from issue |
| `used_at` | `timestamptz` | nullable | Set on exchange; presence means "already rotated" |
| `revoked_at` | `timestamptz` | nullable | Set on sign-out or on reuse detection |
| `replaced_by_id` | `uuid` | nullable, FK → `sessions.id` | The successor row; forms the rotation chain |

**State transitions** — a session is exactly one of:

```
active     used_at IS NULL AND revoked_at IS NULL AND expires_at > now()
rotated    used_at IS NOT NULL                      → replaced_by_id points to successor
revoked    revoked_at IS NOT NULL
expired    expires_at <= now()
```

**Reuse detection**: presenting a row that is already `rotated` or `revoked` means either a client race or a stolen token. Follow `replaced_by_id` to the end of the chain and revoke every row in it, then require sign-in. This is stricter than FR-013 demands and turns theft into a detected event.

**This interacts with the app's refresh mutex and the interaction is the risk.** If the app fires five concurrent refreshes, four present an already-rotated row and the chain gets revoked — signing the user out, which is exactly what SC-003 forbids. The single-flight interceptor (research §6) is what prevents it. Implement and test them together.

**Hashing**: SHA-256 is correct here and argon2 is not. These are high-entropy random tokens, not user-chosen passwords, so there is nothing to brute-force and a deliberately slow hash would only add latency to every refresh.

---

## password_resets

Single-use, time-limited reset tokens.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `user_id` | `uuid` | FK → `users.id`, on delete cascade, indexed | |
| `token_hash` | `char(64)` | **unique**, not null | SHA-256; the plaintext exists only in the email |
| `expires_at` | `timestamptz` | not null | 24 hours (spec Assumptions) |
| `used_at` | `timestamptz` | nullable | Enforces single use |

**Non-disclosure (FR-010) constrains the write path**, not just the response. A request for an unregistered address must do the same observable work as one for a registered address: the rate limit is applied first, the response is identical, and no timing difference reveals whether a row was written. The simplest honest implementation is to always return the same response immediately and do the lookup-and-send afterwards, off the request path.

**On successful reset**, revoke every `active` and `rotated` session for that user. The spec does not state this outright, but a password reset whose old sessions survive means the person who reset — plausibly recovering from compromise — has not actually locked anyone out. Recorded here as a design decision to confirm during `/speckit.tasks`.

---

## Relationships

```
users 1 ──── 1 auth_identities        (UNIQUE user_id — no linking, FR-007)
users 1 ──── N sessions               (rotation chain via replaced_by_id)
users 1 ──── N password_resets
sessions 1 ── 0..1 sessions           (replaced_by_id, self-referencing)
```

Every child cascades on user delete. That costs nothing now and means the erasure path deferred out of M0 has somewhere to start from.

---

## Validation rules, traced to requirements

| Rule | Source |
|---|---|
| Email is syntactically valid and unique, case-insensitively | FR-001, FR-009 |
| Password ≥ 12 characters, no composition rule | FR-002, spec Assumptions |
| Password stored only as an argon2id hash, never recoverable | FR-003 |
| Display name ≤ 80 characters, trimmed; rejection states the reason | FR-027, Story 5 scenario 3 |
| Exactly one identity per user | FR-007 |
| Refresh token invalid after one exchange | FR-013 |
| Reset token single-use and expiring | FR-011 |
| No account state that gates app access | FR-006 |

---

## First migration

One migration creating all four tables with their constraints and indexes. Generated with the TypeORM CLI against the standalone `DataSource`, then **read before committing** — a generated migration is a draft, and Principle IX makes it the only mechanism by which schema changes ever happen.

Checkpoints for the migration being right:

- `synchronize` is `false` in the DataSource and there is no environment variable that could turn it on.
- Every unique constraint above appears in the SQL: `users.email`, `auth_identities.user_id`, `(provider, provider_subject)`, `sessions.token_hash`, `password_resets.token_hash`.
- `down` actually reverses `up`.
- Running it twice is a no-op, and running it against a fresh database produces the same schema as against a migrated one.

## Not in the database: appearance preference

The light/dark/system preference (FR-030 – FR-034) is **device-local** and has no table, column, or endpoint. It lives in MMKV on the device.

This is a deliberate decision, recorded in the plan's Theme architecture section: it matches how the operating system's own appearance setting behaves, and a phone in dark with a tablet in light is normal rather than a state needing reconciliation. The cost is that a new device starts at `system` instead of inheriting a choice.

If cross-device sync is wanted later, it is a nullable `appearance` column on `users`, a field on `PATCH /users/me`, and the device store becoming a cache rather than the source of truth. Nothing in this model blocks that.

No `numeric` columns appear in this feature. The Principle IX rule about nutrition quantities as `numeric` rather than `float` first applies in `002-food-catalog`.
