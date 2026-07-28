// Asserts app/.env.example has not drifted from the code that reads it.
//
// This is a plain node script rather than a jest test on purpose: reading files
// needs fs/__dirname, and adding @types/node to a React Native project makes
// node's globals win over RN's — most visibly `setTimeout` becoming
// NodeJS.Timeout instead of number. Not worth it for one drift check.
//
// Run by `npm run verify`.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = relative => readFileSync(join(here, '..', relative), 'utf8');

/**
 * Declared keys are `KEY=value` at the start of a line. A key commented out
 * because it is optional must be written `#KEY=` with NO space after the hash —
 * that is what separates it from prose like `#   ENVFILE=.env.staging ...`.
 */
const parseEnvFile = contents =>
  contents
    .split('\n')
    .map(line => /^#?([A-Z0-9_]+)=(.*)$/.exec(line.trimEnd()))
    .filter(match => match !== null)
    .map(([, key, value]) => ({ key, value }));

const example = parseEnvFile(read('.env.example'));

// Match the ENV_KEYS array as a block, then pull the quoted names out of it —
// a per-line regex would break the moment prettier collapses the array onto one
// line, and this check failing open is worse than it failing loudly.
const envKeysBlock =
  /ENV_KEYS\s*=\s*\[([\s\S]*?)\]/.exec(
    read('src/config/env.validation.ts'),
  )?.[1] ?? '';

const declaredInCode = [...envKeysBlock.matchAll(/'([A-Z0-9_]+)'/g)].map(
  match => match[1],
);

const declaredInTypes = [
  ...read('src/config/dotenv.d.ts').matchAll(/export const ([A-Z0-9_]+):/g),
].map(match => match[1]);

const problems = [];

const compare = (label, declared) => {
  const inCode = [...declared].sort();
  const inExample = example.map(entry => entry.key).sort();

  for (const missing of inExample.filter(k => !inCode.includes(k))) {
    problems.push(`.env.example declares ${missing}, but ${label} does not`);
  }
  for (const extra of inCode.filter(k => !inExample.includes(k))) {
    problems.push(`${label} declares ${extra}, but .env.example does not`);
  }
};

compare('ENV_KEYS in src/config/env.validation.ts', declaredInCode);
compare('src/config/dotenv.d.ts', declaredInTypes);

// Constitution Principle XIII: everything in .env.example ships inside the
// bundle and must be safe to read out of a decompiled APK. Comments are not
// checked — they discuss secrets deliberately.
for (const { key, value } of example) {
  for (const pattern of [/SECRET/i, /PRIVATE_KEY/i, /\bsk-[A-Za-z0-9]/]) {
    if (pattern.test(key) || pattern.test(value)) {
      problems.push(
        `${key} looks like a secret (${pattern}). Client env ships in the ` +
          'bundle — move it to backend/.',
      );
    }
  }
}

if (declaredInCode.length === 0 || declaredInTypes.length === 0) {
  problems.push(
    'Parsed zero keys from the source files — this check has gone stale and is ' +
      'no longer verifying anything.',
  );
}

if (problems.length > 0) {
  console.error('.env.example drift:');
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exit(1);
}

console.log(
  `.env.example matches src/config (${example.length} keys checked).`,
);
