import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from './base.entity';
import { User } from './user.entity';

/**
 * Single-use, time-limited password reset token.
 *
 * With address verification removed (FR-005), this is the only account recovery
 * route and the only outbound email the product sends.
 *
 * FR-010 constrains the write path, not just the response: a request for an
 * unregistered address must do the same observable work as one for a registered
 * address. The rate limit is applied before the account lookup, the response is
 * identical, and the lookup-and-send happens off the request path so no timing
 * difference reveals whether a row was written.
 */
@Entity('password_resets')
export class PasswordReset extends BaseEntity {
  @Index('ix_password_resets_user')
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  /** SHA-256 of the token. The plaintext exists only in the email. */
  @Index('uq_password_resets_token_hash', { unique: true })
  @Column({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash!: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  /** Enforces single use. */
  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt!: Date | null;
}
