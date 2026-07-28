import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from './base.entity';
import { User } from './user.entity';

/**
 * One row per issued refresh token. Rotated on every use, stored hashed.
 *
 * A session is exactly one of:
 *   active   used_at IS NULL AND revoked_at IS NULL AND expires_at > now()
 *   rotated  used_at IS NOT NULL        → replaced_by_id points at the successor
 *   revoked  revoked_at IS NOT NULL
 *   expired  expires_at <= now()
 *
 * Presenting a row that is already rotated or revoked means either a client race
 * or a stolen token: follow replaced_by_id to the end of the chain and revoke
 * every row in it. That is stricter than FR-013 requires and turns theft into a
 * detected event.
 *
 * ⚠️ This interacts with the app's refresh mutex, and the interaction is the
 * risk. Unsynchronised concurrent refreshes present an already-rotated row, the
 * chain is revoked, and the person is signed out — exactly what SC-003 forbids.
 * The single-flight interceptor (T059) is what prevents it; build and verify the
 * two together.
 */
@Entity('sessions')
export class Session extends BaseEntity {
  @Index('ix_sessions_user')
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  /**
   * SHA-256 of the opaque refresh token. The plaintext is never stored, so a
   * database disclosure yields no usable refresh tokens.
   *
   * SHA-256 rather than argon2 on purpose: these are high-entropy random tokens,
   * not user-chosen passwords, so there is nothing to brute-force and a
   * deliberately slow hash would only add latency to every refresh.
   */
  @Index('uq_sessions_token_hash', { unique: true })
  @Column({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash!: string;

  @Index('ix_sessions_expires_at')
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  /** Set on exchange. Presence means "already rotated". */
  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt!: Date | null;

  /** Set on sign-out, on password reset, or on reuse detection. */
  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt!: Date | null;

  /** The successor row. Forms the rotation chain that reuse detection walks. */
  @Column({ name: 'replaced_by_id', type: 'uuid', nullable: true })
  replacedById!: string | null;
}
