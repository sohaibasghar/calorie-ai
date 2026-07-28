import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Identity } from '../database/entities/identity.entity';
import { PasswordReset } from '../database/entities/password-reset.entity';
import { Session } from '../database/entities/session.entity';
import { UsersModule } from '../users/users.module';

/**
 * Self-contained authentication: its own controller, services, dto and ports.
 * Imports UsersModule for repository access to users rather than reaching into
 * another module's tables directly.
 *
 * Controller and services arrive in phase 3 (T035–T047).
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Identity, Session, PasswordReset]),
    UsersModule,
  ],
  exports: [TypeOrmModule],
})
export class AuthModule {}
