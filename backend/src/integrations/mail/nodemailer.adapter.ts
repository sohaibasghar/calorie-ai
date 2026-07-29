import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

import {
  MailerPort,
  type PasswordResetMail,
} from '../../auth/ports/mailer.port';
import type { Env } from '../../config/env.schema';

@Injectable()
export class NodemailerAdapter extends MailerPort {
  private readonly logger = new Logger(NodemailerAdapter.name);
  private readonly transport: Transporter;
  private readonly from: string;
  private readonly publicUrl: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.transport = createTransport(config.get('SMTP_URL', { infer: true }));
    this.from = config.get('MAIL_FROM', { infer: true });
    this.publicUrl = config.get('API_PUBLIC_URL', { infer: true });
  }

  async sendPasswordReset({ to, token }: PasswordResetMail): Promise<void> {
    const link = `${this.publicUrl}/reset-password?token=${encodeURIComponent(token)}`;

    try {
      await this.transport.sendMail({
        from: this.from,
        to,
        subject: 'Reset your CalorieAI password',
        text: [
          'Someone asked to reset the password for this address.',
          '',
          `Open this link within 24 hours to set a new one: ${link}`,
          '',
          'If that was not you, no action is needed — your password has not changed.',
        ].join('\n'),
      });
    } catch (error) {
      // Deliberately swallowed. FR-010 requires the reset endpoint to respond
      // identically whether or not the address is registered, so a send failure
      // must not change the response. Logged without the address, since a log of
      // who requested a reset is a log of who uses the product.
      this.logger.error(
        `Password reset send failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
