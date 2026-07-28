import { envSchema, type Env } from './env.schema';

/**
 * Passed to ConfigModule.forRoot({ validate }). Runs before anything is wired,
 * so an invalid environment fails the process instead of failing a request.
 *
 * The return value is what ConfigService exposes, and it is the parsed object
 * rather than raw process.env — so ConfigService is a whitelist of declared,
 * coerced, defaulted values and nothing else.
 */
export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map(issue => {
        const key = issue.path.join('.') || '(root)';
        return `  - ${key}: ${issue.message}`;
      })
      .sort()
      .join('\n');

    throw new Error(
      `Invalid environment configuration:\n${details}\n\n` +
        `Copy backend/.env.example to backend/.env and fill in the missing values.`,
    );
  }

  return parsed.data;
}
