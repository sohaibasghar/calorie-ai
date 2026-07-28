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
 */
async function emit(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.init();

  const document = buildSwaggerDocument(app);
  const target = join(__dirname, '..', '..', 'openapi.json');

  writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
  await app.close();

  console.log(
    `openapi.json written (${Object.keys(document.paths ?? {}).length} paths)`,
  );
}

void emit();
