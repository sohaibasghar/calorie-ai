/**
 * The app's view of a backend failure.
 *
 * The backend returns one shape for every error (FR-027) with a stable
 * snake_case `code`. The app switches on that code, never on a message, so
 * wording can change without breaking behaviour.
 *
 * Codes are mirrored from backend/src/contracts/error.contract.ts. They are
 * hand-written here rather than generated because openapi-typescript describes
 * request and response *shapes*, not the enum of codes an endpoint may raise —
 * so this is the one place the two projects agree by convention rather than by
 * codegen. Changing a code on the backend requires changing it here.
 */
export const API_ERROR_CODES = [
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

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Raised when the device has no connectivity — never returned by the server. */
export const OFFLINE = 'offline' as const;

export type FailureCode = ApiErrorCode | typeof OFFLINE;

export class ApiError extends Error {
  constructor(
    readonly code: FailureCode,
    message: string,
    readonly status?: number,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return (
    typeof value === 'string' &&
    (API_ERROR_CODES as readonly string[]).includes(value)
  );
}

/**
 * Normalises anything thrown by the HTTP layer into an ApiError.
 *
 * An unrecognised failure becomes `internal_error` rather than leaking a raw
 * axios message into the UI — those read as gibberish to a person and sometimes
 * contain the request URL.
 */
export function normaliseError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  const candidate = error as {
    response?: { status?: number; data?: unknown };
    request?: unknown;
    message?: string;
  };

  // A request that was sent but got no response is a connectivity failure. This
  // is the branch that produces the retryable offline message (FR-025).
  if (candidate?.request && !candidate?.response) {
    return new ApiError(
      OFFLINE,
      'You appear to be offline. Check your connection and try again.',
    );
  }

  const body = candidate?.response?.data as
    | { error?: { code?: unknown; message?: unknown; details?: unknown } }
    | undefined;
  const code = body?.error?.code;

  if (isApiErrorCode(code)) {
    return new ApiError(
      code,
      typeof body?.error?.message === 'string'
        ? body.error.message
        : 'Something went wrong.',
      candidate?.response?.status,
      body?.error?.details as Record<string, unknown> | undefined,
    );
  }

  return new ApiError(
    'internal_error',
    'Something went wrong. Please try again.',
    candidate?.response?.status,
  );
}

/**
 * Whether retrying could plausibly succeed. A 401 or a 422 cannot, and retrying
 * only delays the message the person needs to act on.
 */
export function isRetryableFailure(error: unknown): boolean {
  const code = error instanceof ApiError ? error.code : undefined;
  if (!code) {
    return false;
  }
  return code === OFFLINE || code === 'internal_error';
}
