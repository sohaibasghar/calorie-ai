import type { ErrorCode } from '../../contracts/error.contract';

/**
 * Base class for failures the application raises deliberately.
 *
 * Application services throw these rather than Nest HTTP exceptions, so they
 * stay free of transport concerns (Principle VIII). The global filter is the
 * single place that maps a code to a status.
 */
export class DomainError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** Sign-up on a taken address. Disclosure here is intentional (FR-009). */
export class EmailAlreadyRegisteredError extends DomainError {
  constructor() {
    super(
      'email_already_registered',
      'That email address is already registered. Sign in instead, or reset your password.',
      { field: 'email' },
    );
  }
}

/**
 * Google sign-in on an address held by a password account (FR-008).
 *
 * Safe to be specific: the person authenticated with the provider that asserts
 * the address, so they have already proven they control it. No second account is
 * created and they are not placed in an empty one.
 */
export class IdentityRouteConflictError extends DomainError {
  constructor() {
    super(
      'identity_route_conflict',
      'This email is registered with a password. Sign in with your password instead.',
      { route: 'password' },
    );
  }
}

/**
 * Wrong password, unknown address, or an address held by a Google account — all
 * three produce this same error, so sign-in does not disclose registration.
 */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('invalid_credentials', 'That email or password is incorrect.');
  }
}

/** Refresh token unknown, expired, already rotated, or revoked. */
export class SessionInvalidError extends DomainError {
  constructor() {
    super('session_invalid', 'Your session has expired. Please sign in again.');
  }
}

export class PasswordTooWeakError extends DomainError {
  constructor(reason: string) {
    super('password_too_weak', reason, { field: 'password' });
  }
}

export class ResetTokenInvalidError extends DomainError {
  constructor() {
    super(
      'reset_token_invalid',
      'That reset link is no longer valid. Request a new one.',
    );
  }
}

export class UnauthenticatedError extends DomainError {
  constructor() {
    super('unauthenticated', 'You need to be signed in to do that.');
  }
}

/**
 * Display name outside the stated bounds (FR-036).
 *
 * `validation_failed` rather than a bespoke code: from the app's point of view
 * this is a field that needs fixing, which is what that code already means. The
 * `field` detail is what lets the screen mark the input rather than show a banner.
 */
export class DisplayNameInvalidError extends DomainError {
  constructor(reason: string) {
    super('validation_failed', reason, { field: 'displayName' });
  }
}

/** Requested record does not exist, or is not this person's to read. */
export class NotFoundError extends DomainError {
  constructor(message = 'That is not available.') {
    super('not_found', message);
  }
}
