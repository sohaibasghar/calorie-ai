import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';

import {
  GoogleIdentityPort,
  type VerifiedGoogleIdentity,
} from '../../auth/ports/google-identity.port';
import type { Env } from '../../config/env.schema';
import { DomainError } from '../../common/errors/domain-error';

/**
 * Verifies a Google ID token server-side.
 *
 * **Nothing from the device is trusted beyond the token itself.** The library
 * checks the signature against Google's published keys, the issuer, the audience
 * against our configured client id, and expiry. A token minted for a different
 * application fails the audience check, which is why the *web* client id must be
 * the one the app passes as `webClientId` (research §3).
 */
@Injectable()
export class GoogleIdentityAdapter extends GoogleIdentityPort {
  private readonly client: OAuth2Client;
  private readonly audience: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.audience = config.get('GOOGLE_CLIENT_ID', { infer: true });
    this.client = new OAuth2Client(this.audience);
  }

  async verifyIdToken(idToken: string): Promise<VerifiedGoogleIdentity> {
    let payload;
    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.audience,
      });
      payload = ticket.getPayload();
    } catch {
      throw new DomainError(
        'validation_failed',
        'That Google sign-in could not be verified. Please try again.',
      );
    }

    if (!payload?.sub || !payload.email) {
      throw new DomainError(
        'validation_failed',
        'That Google account did not provide an email address.',
      );
    }

    return {
      subject: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
    };
  }
}
