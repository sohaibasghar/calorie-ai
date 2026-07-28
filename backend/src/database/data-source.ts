import { DataSource, type DataSourceOptions } from 'typeorm';
import { config as loadDotenv } from 'dotenv';

import { envSchema } from '../config/env.schema';

/**
 * Standalone DataSource for the TypeORM CLI.
 *
 * Exported as the default export because `npm run typeorm -- migration:generate`
 * loads this file directly, without booting Nest. That is deliberate: migrations
 * must be generatable and runnable without the application, so a broken module
 * graph cannot block a schema fix.
 *
 * TypeORM is at 1.x here, not the 0.3.x every tutorial describes. Notably
 * `createConnection` and `Connection` no longer exist, and the postgres options
 * type is `PostgresDataSourceOptions` rather than `PostgresConnectionOptions`.
 * See specs/001-foundation/research.md §1.
 */

// The CLI does not run through ConfigModule, so load .env ourselves and validate
// with the same schema the application uses. A malformed value fails here rather
// than producing a confusing connection error.
loadDotenv();
const env = envSchema.parse(process.env);

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: env.DATABASE_URL,
  ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : false,
  logging: env.DATABASE_LOGGING,

  // Constitution Principle IX: false in every environment, including local
  // development. There is deliberately no env var that can change this — the
  // escape hatch does not exist to be reached for. `no-restricted-syntax` in
  // eslint.config.mjs rejects `synchronize: true` anywhere in this project.
  synchronize: false,

  // Entities are colocated with their module and picked up by glob, so a module
  // owns its table without needing to be registered in two places.
  entities: [__dirname + '/entities/*.entity.{ts,js}'],
  migrations: [__dirname + '/migrations/*.{ts,js}'],

  // Migrations run as an explicit deploy step, never on boot: two instances
  // starting concurrently must not race the migrations table.
  migrationsRun: false,
};

export default new DataSource(dataSourceOptions);
