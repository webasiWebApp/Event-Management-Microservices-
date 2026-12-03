import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { RolesGuard } from './common/auth';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalGuards(new RolesGuard(app.get(Reflector)));
  await app.listen(Number(app.get(ConfigService).get('PORT', 3004)), '0.0.0.0');
}
bootstrap();
