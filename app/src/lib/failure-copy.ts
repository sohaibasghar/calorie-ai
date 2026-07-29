import { OFFLINE, type FailureCode } from './errors';

/**
 * The single place a failure code becomes words a person reads (FR-024).
 *
 * **Why not just show the server's message:** the backend's messages exist to be
 * unambiguous to a developer reading a log. Wording shown to a person is a
 * product decision, needs to be consistent across every screen that can hit the
 * same code, and must not change because someone edited a backend string. So the
 * code is the contract and the wording lives here.
 *
 * Every code gets specific wording. `internal_error` is the *only* generic one —
 * that is the point of FR-024: "something went wrong" for a wrong password is
 * the failure mode being ruled out.
 *
 * Each message says what happened and what to do next; none of them names an
 * internal concept (token, identity, 422).
 */
const COPY: Record<FailureCode, string> = {
  [OFFLINE]:
    'No connection. Check your network and try again — nothing was saved.',

  validation_failed:
    'Some details need fixing. Check the highlighted fields and try again.',

  email_already_registered:
    'An account already uses this email address. Sign in instead, or reset your password.',

  // Says which route to use, because retrying the button they just pressed can
  // never work (SC-012). The server sends the route in its message; this wording
  // is the fallback when the hook does not use that richer text.
  identity_route_conflict:
    'This account was created with a different sign-in method. Use that method to continue.',

  invalid_credentials:
    'That email and password do not match an account. Check both and try again.',

  session_invalid: 'You have been signed out. Sign in again to continue.',

  password_too_weak:
    'Choose a longer password — at least 8 characters, and not a common one.',

  reset_token_invalid:
    'This reset link has expired or has already been used. Request a new one.',

  rate_limited: 'Too many attempts. Wait a minute, then try again.',

  unauthenticated: 'You need to sign in to do that.',

  not_found: 'That is not available any more.',

  // The only intentionally generic message: by definition we do not know what
  // broke, so promising a cause would be a lie. It does say the attempt is
  // repeatable, which `isRetryableFailure` agrees with.
  internal_error: 'Something went wrong on our side. Please try again.',
};

export function failureCopy(code: FailureCode): string {
  return COPY[code] ?? COPY.internal_error;
}
