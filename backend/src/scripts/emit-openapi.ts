import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module';
import { buildSwaggerDocument } from '../swagger';

/**
 * Emits the OpenAPI document to backend/openapi.json.
 *
 * This file is the contract authority's output (Principle VI): the snapshot is
 * copied to app/openapi.json and turned into app/src/lib/api/generated.ts, so
 * the app's types cannot drift from what the server actually validates.
 *
 * Uses `NestFactory.create` without listening — the document is built from the
 * module graph, so no port is bound and this is safe to run in CI.
 *
 * `abortOnError: false` is load-bearing. By default Nest logs a module-graph
 * error and terminates the process itself; combined with `logger: false` that
 * produces an exit code of 1 and **no output whatsoever**, which reads as "the
 * script silently did nothing". With it off, the failure arrives as a rejection
 * the catch below can print.
 */
async function emit(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  await app.init();

  const document = buildSwaggerDocument(app);
  const target = join(__dirname, '..', '..', 'openapi.json');

  writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
  await app.close();

  console.log(
    `openapi.json written (${Object.keys(document.paths ?? {}).length} paths)`,
  );
}

/**
 * Explicit catch rather than `void emit()`: a floating rejection here exited 1
 * while printing nothing, which reads as "the script did nothing" — the worst
 * possible failure for the step the app's types are generated from.
 */
emit().catch((error: unknown) => {
  console.error('Failed to emit openapi.json');
  console.error(error);
  process.exit(1);
});
