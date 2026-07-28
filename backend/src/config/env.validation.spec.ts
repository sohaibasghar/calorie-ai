import { validateEnv } from './env.validation';

const SECRET_A = 'a'.repeat(32);
const SECRET_B = 'b'.repeat(32);

/** Minimum set of required keys, matching .env.example. */
const valid = (): Record<string, string> => ({
  API_PUBLIC_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/calorieai',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: SECRET_A,
  JWT_REFRESH_SECRET: SECRET_B,
  GOOGLE_CLIENT_ID: 'client-id.apps.googleusercontent.com',
  SMTP_URL: 'smtp://localhost:1025',
  MAIL_FROM: 'no-reply@calorieai.local',
  OPENAI_API_KEY: 'sk-test',
  OPENAI_VISION_MODEL: 'gpt-4o-2024-11-20',
  CLOUDINARY_CLOUD_NAME: 'cloud',
  CLOUDINARY_API_KEY: 'key',
  CLOUDINARY_API_SECRET: 'secret',
});

describe('validateEnv', () => {
  it('accepts a complete environment and applies defaults', () => {
    const env = validateEnv(valid());

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.JWT_ACCESS_TTL).toBe('15m');
    expect(env.JWT_REFRESH_TTL).toBe('30d');
    expect(env.OPENAI_TIMEOUT_MS).toBe(30_000);
    expect(env.DATABASE_SSL).toBe(false);
  });

  it('coerces numeric and boolean strings to real types', () => {
    const env = validateEnv({ ...valid(), PORT: '8080', DATABASE_SSL: 'true' });

    expect(env.PORT).toBe(8080);
    expect(typeof env.PORT).toBe('number');
    expect(env.DATABASE_SSL).toBe(true);
  });

  it('drops undeclared variables instead of exposing them', () => {
    const env = validateEnv({ ...valid(), SOME_UNRELATED_HOST_VAR: 'leaked' });

    expect(env).not.toHaveProperty('SOME_UNRELATED_HOST_VAR');
  });

  it('names the missing key when a required variable is absent', () => {
    const { DATABASE_URL: _omitted, ...withoutDatabase } = valid();

    expect(() => validateEnv(withoutDatabase)).toThrow(/DATABASE_URL/);
  });

  it('rejects a JWT secret shorter than 32 characters', () => {
    expect(() =>
      validateEnv({ ...valid(), JWT_ACCESS_SECRET: 'too-short' }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects a malformed URL', () => {
    expect(() =>
      validateEnv({ ...valid(), DATABASE_URL: 'not-a-url' }),
    ).toThrow(/DATABASE_URL/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnv({ ...valid(), NODE_ENV: 'staging-2' })).toThrow(
      /NODE_ENV/,
    );
  });

  it('reports every problem at once, not just the first', () => {
    const { DATABASE_URL: _a, REDIS_URL: _b, ...broken } = valid();

    expect(() => validateEnv(broken)).toThrow(/DATABASE_URL[\s\S]*REDIS_URL/);
  });

  it('treats USDA_API_KEY as optional', () => {
    expect(validateEnv(valid()).USDA_API_KEY).toBeUndefined();
    expect(validateEnv({ ...valid(), USDA_API_KEY: 'k' }).USDA_API_KEY).toBe(
      'k',
    );
  });
});
