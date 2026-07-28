# Endpoints: Foundation

**Feature**: `001-foundation` | Nine endpoints. Every requirement reference is to [spec.md](../spec.md).

Shared shapes:

```ts
User    { id: uuid, email: string, displayName: string | null, createdAt: string }
Tokens  { accessToken: string, refreshToken: string, accessExpiresAt: string }
Session { user: User, tokens: Tokens }
```

---

## POST /auth/register

Create an account with email and password. Grants immediate, complete access — there is no verification step (FR-005, FR-006).

**Body** `{ email: string, password: string }`
**201** `Session`

| Failure | Code |
|---|---|
| Address already registered | `email_already_registered` (409) — disclosure intentional, FR-009 |
| Password below minimum | `password_too_weak` (422) |
| Malformed body | `validation_failed` (422) |
| Too many attempts | `rate_limited` (429) |

Creates `users` + `auth_identities(provider='password')` + first `sessions` row in one transaction. A partially created account must not be representable.

---

## POST /auth/login

**Body** `{ email: string, password: string }`
**200** `Session`

| Failure | Code |
|---|---|
| Unknown address, or wrong password | `invalid_credentials` (401) — identical for both, so login does not disclose registration |
| Address belongs to a Google account | `invalid_credentials` (401) — deliberately the same code; the person is told to try Google in the message, but the code does not distinguish |
| Too many attempts | `rate_limited` (429) |

Note the asymmetry with sign-up, and that it is intentional: sign-up must disclose to be usable at all, login has no such need, so it does not.

---

## POST /auth/google

Verify a Google ID token and either sign in, create an account, or refuse.

**Body** `{ idToken: string }`
**200** `Session` — existing Google identity
**201** `Session` — new account created

| Failure | Code |
|---|---|
| Address held by a password account | `identity_route_conflict` (409) — FR-008. Message names the password route. No account is created and no second account exists |
| Token invalid, expired, wrong audience, or `email_verified` false | `validation_failed` (422) |
| Too many attempts | `rate_limited` (429) |

The server verifies signature, issuer, audience against `GOOGLE_CLIENT_ID`, and expiry. Nothing from the device is trusted beyond the token. Identity is keyed on the provider subject, not the email (see data-model).

---

## POST /auth/refresh

Exchange a refresh token for a new pair. Rotates: the presented token is invalid afterwards (FR-013).

**Body** `{ refreshToken: string }`
**200** `Tokens`

| Failure | Code |
|---|---|
| Unknown, expired, already used, or revoked | `session_invalid` (401) |

Presenting an already-used token revokes the whole rotation chain (reuse detection, research §5). **The app must serialise concurrent refreshes** or it will trip this and sign the user out — the defect SC-003 exists to catch.

---

## POST /auth/logout

**Body** `{ refreshToken: string }`
**204** no content

Revokes that session row. Idempotent: an unknown or already-revoked token still returns 204, since the caller's intent is satisfied either way. The app clears keychain material regardless of the response (FR-016).

---

## POST /auth/password/reset-request

**Body** `{ email: string }`
**202** `{ }` — always, whether or not the address exists (FR-010)

| Failure | Code |
|---|---|
| Too many attempts | `rate_limited` (429) — applied **before** the account lookup, and identically for registered and unregistered addresses, so the limiter is not a disclosure channel (FR-031) |

Response wording and timing must be indistinguishable between the two cases. The account lookup and email send happen off the request path.

---

## POST /auth/password/reset

**Body** `{ token: string, password: string }`
**204** no content

| Failure | Code |
|---|---|
| Token unknown, expired, or used | `reset_token_invalid` (400) |
| Password below minimum | `password_too_weak` (422) |

Marks the reset row used, replaces the password hash, and revokes the user's sessions (data-model decision — a reset that leaves old sessions alive does not lock out whoever prompted it).

---

## GET /users/me

**Auth** required
**200** `User`

| Failure | Code |
|---|---|
| Missing or invalid access token | `unauthenticated` (401) |

The app's cache-first read (Principle XIV): rendered from the persisted cache first, revalidated after.

---

## PATCH /users/me

**Auth** required
**Body** `{ displayName: string | null }`
**200** `User`

| Failure | Code |
|---|---|
| Name too long or otherwise invalid | `validation_failed` (422) — reason stated, previous value retained (Story 5 scenario 3) |
| Missing or invalid access token | `unauthenticated` (401) |

The reference vertical slice (FR-027). Offline attempts fail visibly and retryably and must not be shown as saved (FR-023, FR-024).

---

## GET /health

**Auth** not required
**200** `{ status: "ok", database: "up" | "down" }`

Returns 503 when the database is unreachable, so a deploy check fails rather than reporting a healthy process with no database. Discloses nothing beyond liveness.

---

## Coverage against the spec

| Requirement group | Endpoints |
|---|---|
| FR-001 – FR-004 accounts | register, login, google |
| FR-005 – FR-006 no verification, immediate access | register (201 → `Session`, no gate) |
| FR-007 – FR-008 no linking, refusal | google (`identity_route_conflict`) |
| FR-009 – FR-011 disclosure, reset | register, reset-request, reset |
| FR-012 – FR-016 sessions | refresh, logout |
| FR-025 error shape | all, via the global filter |
| FR-026 – FR-027 profile | GET/PATCH `/users/me` |
| FR-030 – FR-031 rate limiting | register, login, google, reset-request |

Requirements with **no endpoint** are app-side only and correctly absent here: FR-015 three-state launch resolution, FR-017 – FR-020 shell and navigation, FR-021 – FR-024 offline and failure presentation, FR-028 – FR-029 profile display, FR-032 scope boundary.
