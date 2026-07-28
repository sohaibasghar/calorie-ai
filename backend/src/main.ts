import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import type { Env } from './config/env.schema';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Env is already validated by this point — ConfigModule.forRoot runs its
  // validate() during module init, so an invalid value has crashed above.
  const config = app.get(ConfigService<Env, true>);

  await app.listen(config.get('PORT', { infer: true }));
}
void bootstrap();
