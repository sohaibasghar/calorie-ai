import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource, IsNull, Repository, type EntityManager } from 'typeorm';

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
    private readonly dataSource: DataSource,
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
   * Exchanges a refresh token for a new pair, invalidating the presented one
   * (FR-013).
   *
   * **Reuse detection.** Presenting a row that is already rotated or revoked means
   * one of two things: a client that fired concurrent refreshes, or a stolen
   * token being replayed. The two are indistinguishable from here, so the safe
   * response is to revoke the whole chain and force a fresh sign-in. That turns
   * theft into a detected event rather than a silent, indefinite compromise.
   *
   * ⚠️ **This is one half of a mechanism.** The other half is the app's
   * single-flight refresh interceptor (`app/src/lib/api/client.ts`): without it,
   * five concurrent 401s produce five refreshes, four present a token the first
   * already rotated, the chain is revoked, and the person is signed out — exactly
   * what SC-003 forbids. Neither half is correct alone.
   */
  async rotate(refreshToken: string): Promise<TokensDto> {
    const tokenHash = this.hash(refreshToken);

    /**
     * The transaction only *decides*. It must not revoke and then throw:
     * throwing rolls the transaction back, which would undo the revocation and
     * leave reuse detection a silent no-op. Found exactly that way — sequential
     * rotation passed, a replayed token was rejected, and the chain stayed
     * live.
     */
    const outcome = await this.dataSource.transaction<
      | { kind: 'ok'; userId: string }
      | { kind: 'reuse'; sessionId: string }
      | { kind: 'invalid' }
    >(async manager => {
      const repo = manager.getRepository(Session);

      // Locked for the duration: two requests arriving together must not both
      // read `usedAt IS NULL` and both mint a successor.
      const row = await repo
        .createQueryBuilder('s')
        .setLock('pessimistic_write')
        .where('s.token_hash = :tokenHash', { tokenHash })
        .getOne();

      if (!row) {
        return { kind: 'invalid' };
      }

      if (row.usedAt !== null || row.revokedAt !== null) {
        return { kind: 'reuse', sessionId: row.id };
      }

      if (row.expiresAt.getTime() <= Date.now()) {
        // Expired is not theft — no chain revocation, just a dead session.
        return { kind: 'invalid' };
      }

      await repo.update({ id: row.id }, { usedAt: new Date() });
      return { kind: 'ok', userId: row.userId };
    });

    if (outcome.kind === 'reuse') {
      // Committed in its own transaction, so it survives the rejection below.
      await this.revokeChainFrom(outcome.sessionId);
      throw new SessionInvalidError();
    }

    if (outcome.kind === 'invalid') {
      throw new SessionInvalidError();
    }

    const { userId } = outcome;

    // Issued outside the transaction that consumed the old row so a slow JWT
    // signing operation does not hold the row lock.
    const tokens = await this.issue(userId);

    await this.sessions.update(
      { tokenHash },
      {
        replacedById: await this.idOfTokenHash(this.hash(tokens.refreshToken)),
      },
    );

    return tokens;
  }

  private async idOfTokenHash(tokenHash: string): Promise<string | null> {
    const row = await this.sessions.findOne({
      where: { tokenHash },
      select: { id: true },
    });
    return row?.id ?? null;
  }

  /**
   * Revokes the presented row and every successor, following `replaced_by_id`.
   *
   * Walking forward revokes the legitimate current session too, which is
   * intended: when a used token is replayed we cannot tell the thief from the
   * owner, so both are made to sign in again. The bounded loop guards against a
   * cycle introduced by a bug — an unbounded walk here would hang a request.
   */
  private async revokeChainFrom(startId: string): Promise<void> {
    const now = new Date();
    let currentId: string | null = startId;
    let guard = 0;

    while (currentId && guard < 100) {
      const row: Session | null = await this.sessions.findOne({
        where: { id: currentId },
      });
      if (!row) {
        return;
      }
      await this.sessions.update({ id: row.id }, { revokedAt: now });
      currentId = row.replacedById;
      guard += 1;
    }
  }
}
