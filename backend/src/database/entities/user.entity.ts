import { Column, Entity } from 'typeorm';

import { BaseEntity } from './base.entity';

/**
 * A person's account.
 *
 * There is deliberately no `email_verified` column. FR-005 removed address
 * verification entirely, and a nullable column left "for later" would invite
 * code to branch on it.
 */
@Entity('users')
export class User extends BaseEntity {
  /**
   * Stored lower-cased. Uniqueness is enforced by a **functional unique index on
   * `lower(email)`**, added by hand in the migration because TypeORM cannot
   * express a functional index through a decorator.
   *
   * That constraint is load-bearing rather than incidental: FR-009 (sign-up
   * reports an address as already registered) and FR-008 (Google sign-in on a
   * known address is refused) both depend on exactly one account per address. A
   * plain unique index on the raw column would let `Alice@x.com` and
   * `alice@x.com` both exist and break both requirements with no error.
   *
   * Every lookup path must lower-case before comparing — including the Google
   * refusal check.
   */
  @Column({ name: 'email', type: 'varchar', length: 320 })
  email!: string;

  @Column({ name: 'display_name', type: 'varchar', length: 80, nullable: true })
  displayName!: string | null;
}
