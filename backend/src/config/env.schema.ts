import { z } from 'zod';

/**
 * The single description of every environment variable the API reads.
 *
 * Validated once at boot (see validateEnv) so a missing or malformed value is a
 * startup crash with a readable message, not a `undefined` that surfaces three
 * layers deep on the first request that needs it.
 *
 * Constitution Principle XIII: every secret here stays server-side. Nothing in
 * this file may be mirrored into app/.
 */
/**
 * A duration such as `15m` or `30d`.
 *
 * Typed as the template literal rather than a plain string so it satisfies the
 * JWT library's `expiresIn` without a cast — and so a typo like `15x` fails at
 * boot with every other env problem, instead of at the first sign-in attempt.
 */
const durationSchema = z
  .string()
  .regex(
    /^\d+[smhd]$/,
    'Must be a duration such as 15m, 24h or 30d (number followed by s, m, h or d)',
  )
  .transform(value => value as `${number}${'s' | 'm' | 'h' | 'd'}`);

export const envSchema = z.object({
  // ---------------------------------------------------------------- runtime
  NODE_ENV: z
    .enum(['development', 'test', 'staging', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
    .default('info'),

  /** Public origin of this API, used to build links in outbound email. */
  API_PUBLIC_URL: z.url(),

  // --------------------------------------------------------------- database
  DATABASE_URL: z.url(),
  /**
   * Constitution Principle IX: there is deliberately no DATABASE_SYNCHRONIZE
   * variable. Schema changes ship as reviewed migrations, run as a deploy step.
   */
  DATABASE_SSL: z.stringbool().default(false),
  DATABASE_LOGGING: z.stringbool().default(false),

  // ------------------------------------------------------------------ redis
  REDIS_URL: z.url(),

  // ------------------------------------------------------------------- auth
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: durationSchema.default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_REFRESH_TTL: durationSchema.default('30d'),
  /** Audience for Google ID token verification (account linking on verified email). */
  GOOGLE_CLIENT_ID: z.string().min(1),

  // ------------------------------------------------------------------- mail
  SMTP_URL: z.url(),
  MAIL_FROM: z.email(),

  // ----------------------------------------------------------------- vision
  OPENAI_API_KEY: z.string().min(1),
  /**
   * Constitution Principle XI: the model id is pinned and recorded on every
   * inference run. It is never resolved implicitly to "latest" — a silent
   * provider-side model change is an unattributable accuracy regression.
   */
  OPENAI_VISION_MODEL: z.string().min(1),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),

  // ---------------------------------------------------------------- storage
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),

  // ------------------------------------------------------------- nutrition
  /** Optional until 002-food-catalog picks a provider (PRD open question 1). */
  USDA_API_KEY: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;
