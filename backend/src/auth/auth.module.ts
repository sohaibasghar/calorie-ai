import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import type { Env } from '../config/env.schema';
import { Identity } from '../database/entities/identity.entity';
import { PasswordReset } from '../database/entities/password-reset.entity';
import { Session } from '../database/entities/session.entity';
import { User } from '../database/entities/user.entity';
import { GoogleIdentityAdapter } from '../integrations/identity/google-identity.adapter';
import { NodemailerAdapter } from '../integrations/mail/nodemailer.adapter';
import { UsersModule } from '../users/users.module';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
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
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    PasswordResetService,
    { provide: PasswordHasherPort, useClass: Argon2PasswordHasher },
    { provide: GoogleIdentityPort, useClass: GoogleIdentityAdapter },
    { provide: MailerPort, useClass: NodemailerAdapter },
    JwtAuthGuard,
  ],
  // JwtModule is exported so a feature importing AuthModule can use the guard
  // without registering the JWT secret a second time.
  exports: [SessionService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
