/**
 * Password hashing, behind a port so the algorithm and its cost parameters can be
 * raised without touching any service.
 *
 * A plain abstract class rather than an interface: it doubles as the Nest DI
 * token, which an interface cannot (interfaces do not exist at runtime).
 */
export abstract class PasswordHasherPort {
  abstract hash(plaintext: string): Promise<string>;

  /**
   * MUST be constant-time with respect to the stored hash, and MUST return false
   * rather than throwing on a malformed hash — a throw would surface as a 500 and
   * distinguish "corrupt record" from "wrong password" to an attacker.
   */
  abstract verify(hash: string, plaintext: string): Promise<boolean>;
}
