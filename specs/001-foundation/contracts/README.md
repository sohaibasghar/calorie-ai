# API Contracts: Foundation

**Feature**: `001-foundation` | **Date**: 2026-07-28

## Where the contract lives

zod schemas in `backend/src/contracts/` are the sole authority (Principle VI). They drive three things from one definition:

1. request and response validation, via `nestjs-zod`
2. the OpenAPI document, via `@nestjs/swagger`
3. the app's types, via `openapi-typescript`

```bash
cd backend && npm run openapi:emit     # → backend/openapi.json
cp backend/openapi.json app/openapi.json   # deliberate, reviewable step
cd app && npm run api:types            # → app/src/lib/api/generated.ts (committed)
```

CI on `app` regenerates and runs `git diff --exit-code` on `generated.ts`. Drift is a red build, not a runtime `undefined`.

`app/src/lib/api/generated.ts` MUST NOT be hand-edited. `app`'s eslint config already ignores it for linting and formatting, and `no-restricted-imports` steers imports to the right specifier.

## Error shape

One shape for every failure, so the app can switch on a code rather than parse a message (FR-025).

```json
{
  "error": {
    "code": "identity_route_conflict",
    "message": "This email is registered with a password. Sign in with your password.",
    "details": { "field": "email" }
  }
}
```

`code` is a stable snake_case string and is part of the contract — renaming one is a breaking change. `message` is human-readable and may change freely. `details` is optional and shape-varies by code.

### Codes this feature defines

| Code | Status | Meaning |
|---|---|---|
| `validation_failed` | 422 | Request body failed schema validation; `details.issues` lists fields |
| `email_already_registered` | 409 | Sign-up on a taken address (FR-009 — disclosure is intentional here) |
| `identity_route_conflict` | 409 | Google sign-in on an address held by a password account (FR-008) |
| `invalid_credentials` | 401 | Wrong email or password; wording identical for both |
| `session_invalid` | 401 | Refresh token unknown, expired, already used, or revoked |
| `password_too_weak` | 422 | Below the stated minimum (FR-002) |
| `reset_token_invalid` | 400 | Reset token unknown, expired, or already used |
| `rate_limited` | 429 | Limit exceeded (FR-030); `Retry-After` header set |
| `unauthenticated` | 401 | Missing or invalid access token |
| `internal_error` | 500 | Unanticipated; no internal detail leaks into `message` |

**Not defined, deliberately**: any code meaning "this address does not exist". FR-010 forbids the reset path from revealing it, and no other path needs it.

## Conventions

- **Transport**: JSON over HTTPS. No API version prefix in M0 — the app and API deploy together and there is no third-party consumer. Versioning arrives when one exists.
- **Auth**: `Authorization: Bearer <access token>` on protected routes, enforced by a guard, not per-controller checks.
- **Refresh tokens are never sent in a URL** and never logged.
- **Timestamps**: ISO 8601 with offset, UTC instants.
- **No PII in logs**: the request logging interceptor records method, path, status, and duration — never bodies, tokens, or email addresses.
- **Timing equivalence** is part of the contract on `POST /auth/password/reset-request` (FR-010), not merely a quality goal.

See [endpoints.md](./endpoints.md) for the nine endpoints.
