export type PasswordResetMail = {
  to: string;
  /** The plaintext token. Exists only here and in the message — never stored. */
  token: string;
};

/**
 * Outbound mail. With address verification removed (FR-005), password reset is
 * the only message the product sends.
 *
 * Behind a port so a service can be tested by asserting "a reset was sent to X"
 * without a network, and so swapping providers is a config change.
 */
export abstract class MailerPort {
  abstract sendPasswordReset(mail: PasswordResetMail): Promise<void>;
}
