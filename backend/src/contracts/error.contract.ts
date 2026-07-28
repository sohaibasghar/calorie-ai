import { z } from 'zod';

/**
 * The single failure shape every endpoint returns (FR-027).
 *
 * `code` is part of the contract and is what the app switches on — renaming one
 * is a breaking change. `message` is human-readable and may change freely.
 *
 * See specs/001-foundation/contracts/README.md.
 */
export const ERROR_CODES = [
  'validation_failed',
  'email_already_registered',
  'identity_route_conflict',
  'invalid_credentials',
  'session_invalid',
  'password_too_weak',
  'reset_token_invalid',
  'rate_limited',
  'unauthenticated',
  'not_found',
  'internal_error',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const errorSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export type ErrorResponse = z.infer<typeof errorSchema>;

/**
 * There is deliberately no code meaning "this address does not exist". FR-010
 * forbids the reset path from revealing it, and no other path needs it.
 */
export const HTTP_STATUS_BY_CODE: Record<ErrorCode, number> = {
  validation_failed: 422,
  email_already_registered: 409,
  identity_route_conflict: 409,
  invalid_credentials: 401,
  session_invalid: 401,
  password_too_weak: 422,
  reset_token_invalid: 400,
  rate_limited: 429,
  unauthenticated: 401,
  not_found: 404,
  internal_error: 500,
};
