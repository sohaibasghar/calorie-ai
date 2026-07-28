import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

/**
 * Builds the OpenAPI document from the zod schemas in src/contracts, so one
 * definition drives validation, documentation, and the app's generated types
 * (Principle VI).
 *
 * **Lives here rather than in main.ts on purpose.** main.ts calls
 * `void bootstrap()` at module scope, so importing anything from it starts the
 * server — which made `npm run openapi:emit` fail with EADDRINUSE while trying
 * to write a file.
 *
 * nestjs-zod v5 dropped `patchNestJsSwagger()`. DTOs built with `createZodDto`
 * are understood directly and `cleanupOpenApiDoc` normalises the result; any
 * example calling patchNestJsSwagger is pre-v5.
 */
export function buildSwaggerDocument(
  app: Parameters<typeof SwaggerModule.createDocument>[0],
) {
  const config = new DocumentBuilder()
    .setTitle('CalorieAI API')
    .setDescription(
      'Contract authority for the app. Types in app/src/lib/api/generated.ts are generated from this document — never hand-written.',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();

  return cleanupOpenApiDoc(SwaggerModule.createDocument(app, config));
}
