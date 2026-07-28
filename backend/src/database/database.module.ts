import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import type { Env } from '../config/env.schema';
import { dataSourceOptions } from './data-source';

/**
 * Wires TypeORM into Nest, reading connection values through ConfigService so
 * the application uses the validated, coerced env rather than raw process.env.
 *
 * The options are derived from the same `dataSourceOptions` the CLI uses, so the
 * application and the migration tooling cannot disagree about entity globs or
 * about `synchronize`.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        ...dataSourceOptions,
        url: config.get('DATABASE_URL', { infer: true }),
        ssl: config.get('DATABASE_SSL', { infer: true })
          ? { rejectUnauthorized: false }
          : false,
        logging: config.get('DATABASE_LOGGING', { infer: true }),
        // Restated rather than inherited, so that reading this file alone makes
        // the guarantee visible (Principle IX).
        synchronize: false,
      }),
    }),
  ],
})
export class DatabaseModule {}
