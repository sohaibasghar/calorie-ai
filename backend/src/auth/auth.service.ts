import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import {
  EmailAlreadyRegisteredError,
  IdentityRouteConflictError,
  InvalidCredentialsError,
} from '../common/errors/domain-error';
import type { SessionDto } from '../contracts/auth.contract';
import { Identity } from '../database/entities/identity.entity';
import { User } from '../database/entities/user.entity';
import { UsersService } from '../users/users.service';
import { GoogleIdentityPort } from './ports/google-identity.port';
import { PasswordHasherPort } from './ports/password-hasher.port';
import { SessionService } from './session.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Identity)
    private readonly identities: Repository<Identity>,
    private readonly dataSource: DataSource,
    private readonly hasher: PasswordHasherPort,
    private readonly google: GoogleIdentityPort,
    private readonly sessions: SessionService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Email is compared lower-cased everywhere, matching the functional unique
   * index on `lower(email)`. Comparing raw would let `Alice@x.com` slip past the
   * duplicate check and then fail at the database with a 500 instead of a clean
   * 409.
   */
  private findUserByEmail(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('u')
      .where('lower(u.email) = lower(:email)', { email })
      .getOne();
  }

  /**
   * Registration (FR-001, FR-002, FR-006, FR-009).
   *
   * User, identity, and first session are created in **one transaction**: a
   * person with an account but no identity could never sign in and could never
   * re-register, since the address would be taken. That state must not be
   * representable.
   */
  async register(email: string, password: string): Promise<SessionDto> {
    if (await this.findUserByEmail(email)) {
      // Disclosure is intentional here (FR-009). With no verification step, a
      // successful sign-up signs you straight in and a blocked one does not, so
      // the outcomes are distinguishable anyway — see the spec's Clarifications.
      throw new EmailAlreadyRegisteredError();
    }

    const passwordHash = await this.hasher.hash(password);

    const { user, tokens } = await this.dataSource.transaction(
      async manager => {
        const created = await manager.save(
          manager.create(User, {
            email: email.toLowerCase(),
            displayName: null,
          }),
        );

        await manager.save(
          manager.create(Identity, {
            userId: created.id,
            provider: 'password',
            passwordHash,
            providerSubject: null,
          }),
        );

        return {
          user: created,
          tokens: await this.sessions.issue(created.id, manager),
        };
      },
    );

    return { user: this.usersService.toDto(user), tokens };
  }

  /**
   * Password sign-in.
   *
   * Every failure returns the same error, so sign-in discloses nothing about
   * whether an address is registered — including when the address belongs to a
   * Google account. Note the asymmetry with registration, which must disclose to
   * be usable at all; that is deliberate, not an oversight.
   */
  async login(email: string, password: string): Promise<SessionDto> {
    const user = await this.findUserByEmail(email);
    if (!user) {
      throw new InvalidCredentialsError();
    }

    const identity = await this.identities.findOne({
      where: { userId: user.id },
    });

    if (
      !identity ||
      identity.provider !== 'password' ||
      !identity.passwordHash
    ) {
      throw new InvalidCredentialsError();
    }

    if (!(await this.hasher.verify(identity.passwordHash, password))) {
      throw new InvalidCredentialsError();
    }

    return {
      user: this.usersService.toDto(user),
      tokens: await this.sessions.issue(user.id),
    };
  }

  /**
   * Google sign-in (FR-007, FR-008).
   *
   * Three outcomes: an existing Google identity signs in, an unknown address
   * creates an account, and an address already held by a password account is
   * **refused**. No second account is created and the person is never placed in
   * an empty one — SC-011.
   *
   * Being specific in the refusal is safe: the person authenticated with the
   * provider that asserts the address, so they have already proven they control
   * it. Nothing is disclosed that they did not already know.
   */
  async signInWithGoogle(
    idToken: string,
  ): Promise<{ session: SessionDto; created: boolean }> {
    const verified = await this.google.verifyIdToken(idToken);

    const existingIdentity = await this.identities.findOne({
      where: { provider: 'google', providerSubject: verified.subject },
    });

    if (existingIdentity) {
      const user = await this.users.findOneOrFail({
        where: { id: existingIdentity.userId },
      });
      return {
        session: {
          user: this.usersService.toDto(user),
          tokens: await this.sessions.issue(user.id),
        },
        created: false,
      };
    }

    const userWithAddress = await this.findUserByEmail(verified.email);
    if (userWithAddress) {
      // The address exists but not under this Google subject — so it belongs to a
      // password account, or to a different Google account that shares the
      // address (which Google does not permit). Identities are never linked.
      throw new IdentityRouteConflictError();
    }

    const { user, tokens } = await this.dataSource.transaction(
      async manager => {
        const created = await manager.save(
          manager.create(User, {
            email: verified.email.toLowerCase(),
            displayName: null,
          }),
        );

        await manager.save(
          manager.create(Identity, {
            userId: created.id,
            provider: 'google',
            providerSubject: verified.subject,
            passwordHash: null,
          }),
        );

        return {
          user: created,
          tokens: await this.sessions.issue(created.id, manager),
        };
      },
    );

    return {
      session: { user: this.usersService.toDto(user), tokens },
      created: true,
    };
  }
}
