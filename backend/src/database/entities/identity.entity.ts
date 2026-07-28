import { Check, Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';

import { BaseEntity } from './base.entity';
import { User } from './user.entity';

export type IdentityProvider = 'password' | 'google';

/**
 * How one person proves who they are.
 *
 * **Exactly one row per user**, enforced by the unique constraint on `user_id`
 * rather than merely expected. FR-007 forbids linking identities, and an
 * unenforced invariant is one bug away from being false.
 *
 * `userId` and the `user` relation deliberately share one column via matching
 * `name` and `JoinColumn`. Declared separately, TypeORM emits two columns — a
 * NOT NULL `userId` with no foreign key and a nullable `user_id` carrying the
 * constraint — which is worse than either alone.
 */
@Entity('auth_identities')
// Exactly one identity per person (FR-007). This constraint is what makes "the
// route you registered with is the only route to this account" true in the
// database rather than only in the service.
@Index('uq_auth_identities_user', ['userId'], { unique: true })
// One app account per Google subject. Partial, because the column is null for
// password identities and several nulls must not collide.
@Index('uq_auth_identities_provider_subject', ['provider', 'providerSubject'], {
  unique: true,
  where: 'provider_subject IS NOT NULL',
})
// Without this, a half-populated row is representable: a password identity with
// no hash, or a google identity with no subject.
@Check(
  'ck_auth_identities_shape',
  `(provider = 'password' AND password_hash IS NOT NULL AND provider_subject IS NULL)
   OR (provider = 'google' AND provider_subject IS NOT NULL AND password_hash IS NULL)`,
)
export class Identity extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'provider', type: 'varchar', length: 20 })
  provider!: IdentityProvider;

  /** argon2id hash. Present only when provider is 'password'. */
  @Column({ name: 'password_hash', type: 'text', nullable: true })
  passwordHash!: string | null;

  /**
   * Google's stable subject claim — not the email address.
   *
   * Keyed on the subject because a person's Google email can change, and keying
   * on the email would strand them from their own account after a rename.
   */
  @Column({
    name: 'provider_subject',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  providerSubject!: string | null;
}
