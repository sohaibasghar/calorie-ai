import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import type { Env } from '../../config/env.schema';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Makes `JwtAuthGuard` importable by any feature module.
 *
 * **Why this is not just exported from AuthModule:** AuthModule imports
 * UsersModule (it creates and reads people), so UsersModule importing AuthModule
 * back to get the guard would be a module cycle — resolvable with `forwardRef`,
 * but that hides a real design problem rather than fixing it. This module depends
 * on nothing but config, so every feature can import it and no cycle is possible.
 *
 * It registers the JWT secret so an importing module does not have to know how
 * access tokens are signed — which is the point: a feature declares "these routes
 * need a signed-in person", not how signing works.
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
      }),
    }),
  ],
  providers: [JwtAuthGuard],
  exports: [JwtAuthGuard, JwtModule],
})
export class JwtAuthModule {}
