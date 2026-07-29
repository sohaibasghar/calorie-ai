import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

import type { Env } from '../../config/env.schema';
import { UnauthenticatedError } from '../errors/domain-error';

/** What the guard attaches. Read via the CurrentUser decorator. */
export type AuthenticatedRequest = Request & { userId?: string };

/**
 * Verifies the access token and attaches the person's id.
 *
 * A guard rather than a per-handler check, so a new protected route cannot be
 * left unguarded by omission — which is the failure mode of checking in each
 * handler.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      throw new UnauthenticatedError();
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
      });
      request.userId = payload.sub;
      return true;
    } catch {
      // Expired, tampered, or signed with another key — all identical to the
      // caller. Distinguishing them would tell an attacker which guess was close.
      throw new UnauthenticatedError();
    }
  }
}
