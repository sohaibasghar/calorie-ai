/** What the app's Google sign-in yields once the server has verified it. */
export type VerifiedGoogleIdentity = {
  /** Google's stable subject claim. Keyed on this, never the email (FR-007). */
  subject: string;
  email: string;
  /** The provider's own assertion. Never trusted from the device. */
  emailVerified: boolean;
};

/**
 * Verifies a Google ID token. Behind a port so the eval-style A/B and the
 * substitution of a second provider stay config changes (Principle VIII).
 */
export abstract class GoogleIdentityPort {
  /**
   * MUST verify signature, issuer, audience against the configured client id, and
   * expiry. MUST reject rather than return a partially-trusted result.
   */
  abstract verifyIdToken(idToken: string): Promise<VerifiedGoogleIdentity>;
}
