// Asserts src/theme/roles.cjs lists exactly the semantic roles defined in
// src/theme/semantic.ts.
//
// The duplication exists because a Tailwind config cannot import TypeScript, so
// tailwind.config.js requires the .cjs list. A role in one file and not the other
// resolves to an undefined CSS variable, which renders as transparent — it looks
// like a styling mistake rather than a missing definition, so it is worth a build
// failure. Same pattern and rationale as check-env-example.mjs.
//
// Run by `npm run verify`.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = relative => readFileSync(join(here, '..', relative), 'utf8');

/** Role names are the quoted keys of the `light` map in semantic.ts. */
function rolesInSemantic() {
  const source = read('src/theme/semantic.ts');
  const block = /const light = \{([\s\S]*?)\n\} as const;/.exec(source)?.[1];
  if (!block) {
    return [];
  }
  return [...block.matchAll(/^\s+'?([a-z][a-z-]*)'?:/gm)].map(m => m[1]);
}

function rolesInCjs() {
  const source = read('src/theme/roles.cjs');
  const block = /SEMANTIC_ROLES = \[([\s\S]*?)\];/.exec(source)?.[1];
  if (!block) {
    return [];
  }
  return [...block.matchAll(/'([a-z][a-z-]*)'/g)].map(m => m[1]);
}

const semantic = rolesInSemantic();
const cjs = rolesInCjs();
const problems = [];

if (semantic.length === 0 || cjs.length === 0) {
  problems.push(
    'Parsed zero roles from one of the files — this check has gone stale and is no longer verifying anything.',
  );
}

for (const role of semantic.filter(r => !cjs.includes(r))) {
  problems.push(
    `semantic.ts defines "${role}", but roles.cjs does not list it`,
  );
}
for (const role of cjs.filter(r => !semantic.includes(r))) {
  problems.push(
    `roles.cjs lists "${role}", but semantic.ts does not define it`,
  );
}

if (problems.length > 0) {
  console.error('Design token drift:');
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exit(1);
}

console.log(`Semantic roles agree (${semantic.length} roles checked).`);
