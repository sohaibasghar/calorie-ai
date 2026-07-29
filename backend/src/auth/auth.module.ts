import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Identity } from '../database/entities/identity.entity';
import { PasswordReset } from '../database/entities/password-reset.entity';
import { Session } from '../database/entities/session.entity';
import { User } from '../database/entities/user.entity';
import { GoogleIdentityAdapter } from '../integrations/identity/google-identity.adapter';
import { NodemailerAdapter } from '../integrations/mail/nodemailer.adapter';
import { JwtAuthModule } from '../common/guards/jwt-auth.module';
import { UsersModule } from '../users/users.module';
import { Argon2PasswordHasher } from './argon2-password-hasher';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordResetService } from './password-reset.service';
import { GoogleIdentityPort } from './ports/google-identity.port';
import { MailerPort } from './ports/mailer.port';
import { PasswordHasherPort } from './ports/password-hasher.port';
import { SessionService } from './session.service';

/**
 * Self-contained authentication: controller, services, dto, and the ports it
 * depends on.
 *
 * Ports are bound to adapters here and nowhere else. That binding is the whole
 * payoff of Principle VIII — substituting a provider is a change to these three
 * lines, not a change to any service.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([User, Identity, Session, PasswordReset]),
    UsersModule,
    // Brings JwtService and the guard. Registering JwtModule here as well would
    // mean two places knowing the access-token secret.
    JwtAuthModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    PasswordResetService,
    { provide: PasswordHasherPort, useClass: Argon2PasswordHasher },
    { provide: GoogleIdentityPort, useClass: GoogleIdentityAdapter },
    { provide: MailerPort, useClass: NodemailerAdapter },
  ],
  // JwtAuthModule is re-exported so a feature importing AuthModule gets the
  // guard (and JwtService) too, without needing to know where they come from.
  // Exporting JwtModule as well would be rejected: a module may only export what
  // it imports or provides, and AuthModule no longer imports JwtModule directly.
  exports: [SessionService, JwtAuthModule],
})
export class AuthModule {}
