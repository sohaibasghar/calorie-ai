import { readFileSync } from 'fs';
import { join } from 'path';

import { envSchema } from './env.schema';

/**
 * .env.example is the only documentation a new contributor reads before their
 * first boot. Drift between it and the schema is the classic env failure, so it
 * is asserted rather than trusted.
 */
/**
 * Declared keys are `KEY=value` at the start of a line. A key commented out
 * because it is optional must be written `#KEY=` with NO space after the hash —
 * that is what distinguishes it from prose that happens to contain an `=`.
 */
function keysInEnvExample(): string[] {
  const contents = readFileSync(join(__dirname, '../../.env.example'), 'utf8');

  return contents
    .split('\n')
    .map(line => /^#?([A-Z0-9_]+)=/.exec(line.trimEnd())?.[1])
    .filter((key): key is string => Boolean(key));
}

describe('.env.example', () => {
  it('documents exactly the keys the schema declares', () => {
    const declared = Object.keys(envSchema.shape).sort();

    expect(keysInEnvExample().sort()).toEqual(declared);
  });

  it('has no DATABASE_SYNCHRONIZE escape hatch', () => {
    // Constitution Principle IX: schema changes are migrations, never sync.
    expect(Object.keys(envSchema.shape)).not.toContain('DATABASE_SYNCHRONIZE');
    expect(keysInEnvExample()).not.toContain('DATABASE_SYNCHRONIZE');
  });

  it('parses cleanly once the placeholder secrets are long enough', () => {
    const raw = Object.fromEntries(
      readFileSync(join(__dirname, '../../.env.example'), 'utf8')
        .split('\n')
        .map(line => /^([A-Z0-9_]+)=(.*)$/.exec(line.trim()))
        .filter((m): m is RegExpExecArray => m !== null)
        .map(m => [m[1], m[2]]),
    );

    // The committed placeholders are intentionally realistic, so the example
    // file itself must satisfy the schema. If this fails, .env.example would
    // send a new contributor straight into a startup crash.
    expect(envSchema.safeParse(raw).success).toBe(true);
  });
});
