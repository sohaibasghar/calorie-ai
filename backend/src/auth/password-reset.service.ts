import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource, IsNull, LessThan, MoreThan, Repository } from 'typeorm';

import { ResetTokenInvalidError } from '../common/errors/domain-error';
import { Identity } from '../database/entities/identity.entity';
import { PasswordReset } from '../database/entities/password-reset.entity';
import { User } from '../database/entities/user.entity';
import { MailerPort } from './ports/mailer.port';
import { PasswordHasherPort } from './ports/password-hasher.port';
import { SessionService } from './session.service';

const RESET_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectRepository(PasswordReset)
    private readonly resets: Repository<PasswordReset>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Identity)
    private readonly identities: Repository<Identity>,
    private readonly dataSource: DataSource,
    private readonly hasher: PasswordHasherPort,
    private readonly mailer: MailerPort,
    private readonly sessions: SessionService,
  ) {}

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Requests a reset (FR-010).
   *
   * **Returns immediately and unconditionally.** The lookup and the send happen
   * after this method has resolved, deliberately off the request path — because
   * FR-010 requires the response to be indistinguishable in *timing* as well as
   * wording, and an address that exists would otherwise take a database round
   * trip plus an SMTP handshake longer than one that does not.
   *
   * The caller must apply the rate limit **before** invoking this, and identically
   * for registered and unregistered addresses, or the limiter itself becomes the
   * disclosure channel FR-031 forbids.
   */
  request(email: string): void {
    // Intentionally not awaited. Errors are logged inside, never surfaced.
    void this.deliver(email);
  }

  private async deliver(email: string): Promise<void> {
    try {
      const user = await this.users
        .createQueryBuilder('u')
        .where('lower(u.email) = lower(:email)', { email })
        .getOne();

      if (!user) {
        // No account. Nothing to send, and nothing observable to the caller —
        // which is the entire point of this method being off the request path.
        return;
      }

      const identity = await this.identities.findOne({
        where: { userId: user.id },
      });

      if (identity?.provider !== 'password') {
        // A Google account has no password to reset. Sending "you signed up with
        // Google" would be helpful, but it would also confirm the address is
        // registered to anyone who can read the mailbox — and the person asking
        // may not be the owner.
        return;
      }

      const token = randomBytes(32).toString('base64url');

      await this.resets.save(
        this.resets.create({
          userId: user.id,
          tokenHash: this.hash(token),
          expiresAt: new Date(Date.now() + RESET_TTL_MS),
        }),
      );

      await this.mailer.sendPasswordReset({ to: user.email, token });
    } catch (error) {
      this.logger.error(
        `Password reset delivery failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * Consumes a reset token and sets a new password (FR-011).
   *
   * Marks the row used, replaces the hash, and revokes every live session — all
   * in one transaction. Revoking matters: whoever is resetting is plausibly
   * recovering from a compromise, and a reset that leaves the attacker's session
   * alive has not locked anybody out.
   */
  async reset(token: string, password: string): Promise<void> {
    const row = await this.resets.findOne({
      where: {
        tokenHash: this.hash(token),
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });

    if (!row) {
      throw new ResetTokenInvalidError();
    }

    const passwordHash = await this.hasher.hash(password);

    await this.dataSource.transaction(async manager => {
      await manager.update(
        PasswordReset,
        { id: row.id },
        { usedAt: new Date() },
      );
      await manager.update(
        Identity,
        { userId: row.userId, provider: 'password' },
        { passwordHash },
      );
      await this.sessions.revokeAllForUser(row.userId, manager);
    });
  }

  /**
   * Housekeeping for expired rows. Not scheduled yet — there is no job runner in
   * this feature — but kept here so the need is visible rather than discovered
   * when the table is large.
   */
  async purgeExpired(): Promise<number> {
    const result = await this.resets.delete({
      expiresAt: LessThan(new Date()),
    });
    return result.affected ?? 0;
  }
}
