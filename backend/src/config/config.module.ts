import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';

import { validateEnv } from './env.validation';

/**
 * Global env access. Inject `ConfigService<Env, true>` and read with
 * `config.get('DATABASE_URL', { infer: true })` for a typed, non-optional value.
 *
 * `.env` is read only outside production; in staging and production the values
 * come from the deployment environment, never from a file on disk.
 */
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
      ignoreEnvFile: process.env.NODE_ENV === 'production',
      envFilePath: ['.env'],
    }),
  ],
})
export class ConfigModule {}
