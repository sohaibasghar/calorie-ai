import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';

import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import type { Env } from './config/env.schema';
import { buildSwaggerDocument } from './swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Env is already validated by this point — ConfigModule.forRoot runs its
  // validate() during module init, so an invalid value has crashed above.
  const config = app.get(ConfigService<Env, true>);

  // zod for every request body (Principle VI). class-validator is deliberately
  // not used: it cannot generate the OpenAPI document the app's types come from.
  app.useGlobalPipes(new ZodValidationPipe());

  // One failure shape for every endpoint (FR-027).
  app.useGlobalFilters(new AllExceptionsFilter());

  SwaggerModule.setup('docs', app, buildSwaggerDocument(app));

  await app.listen(config.get('PORT', { infer: true }));
}
void bootstrap();
