import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { IsNull, Repository, type EntityManager } from 'typeorm';

import { SessionInvalidError } from '../common/errors/domain-error';
import type { Env } from '../config/env.schema';
import { Session } from '../database/entities/session.entity';
import type { TokensDto } from '../contracts/auth.contract';

/**
 * Issues, rotates, and revokes sessions.
 *
 * The refresh token is opaque and high-entropy, stored only as a SHA-256 hash.
 * SHA-256 rather than argon2 deliberately: there is nothing to brute-force in 32
 * random bytes, so a slow hash would only add latency to every refresh.
 */
@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessions: Repository<Session>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private refreshLifetimeMs(): number {
    // TTL is expressed as a duration string for the JWT; the refresh row needs a
    // date. Parsed here rather than duplicating the number in env.
    const ttl = this.config.get('JWT_REFRESH_TTL', { infer: true });
    const match = /^(\d+)([smhd])$/.exec(ttl);
    const unit = { s: 1e3, m: 6e4, h: 3.6e6, d: 8.64e7 } as const;
    if (!match?.[1] || !match[2]) {
      // 30 days, matching .env.example's default.
      return 30 * unit.d;
    }
    return Number(match[1]) * unit[match[2] as keyof typeof unit];
  }

  /**
   * Issues a new access/refresh pair for a person.
   *
   * Accepts an optional EntityManager so registration can create the user, the
   * identity, and the first session in one transaction — a half-created account
   * with no session must not be representable.
   */
  async issue(userId: string, manager?: EntityManager): Promise<TokensDto> {
    const repo = manager ? manager.getRepository(Session) : this.sessions;

    const refreshToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.refreshLifetimeMs());

    await repo.save(
      repo.create({
        userId,
        tokenHash: this.hash(refreshToken),
        expiresAt,
      }),
    );

    const accessTtl = this.config.get('JWT_ACCESS_TTL', { infer: true });

    const accessToken = await this.jwt.signAsync(
      { sub: userId },
      {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
        expiresIn: accessTtl,
      },
    );

    const decoded = this.jwt.decode<{ exp?: number }>(accessToken);
    const accessExpiresAt = new Date(
      (decoded?.exp ?? Math.floor(Date.now() / 1000) + 900) * 1000,
    );

    return {
      accessToken,
      refreshToken,
      accessExpiresAt: accessExpiresAt.toISOString(),
    };
  }

  /**
   * Revokes every live session for a person.
   *
   * Called on password reset. Not stated outright in the spec, but a reset whose
   * old sessions survive has not locked out whoever prompted it — and someone
   * resetting a password is plausibly recovering from a compromise.
   */
  async revokeAllForUser(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    const repo = manager ? manager.getRepository(Session) : this.sessions;
    await repo.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  /** Revokes one session by its refresh token. Idempotent (FR-016). */
  async revokeByToken(refreshToken: string): Promise<void> {
    await this.sessions.update(
      { tokenHash: this.hash(refreshToken), revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  /**
   * Placeholder for rotation with reuse detection, which lands with T056 in
   * phase 4 together with the app's single-flight refresh interceptor.
   *
   * The two are halves of one mechanism and must be built together: rotation
   * without client-side serialisation revokes the chain on concurrent refreshes
   * and signs people out, which is exactly what SC-003 forbids.
   */
  rotate(_refreshToken: string): Promise<TokensDto> {
    return Promise.reject(new SessionInvalidError());
  }
}
