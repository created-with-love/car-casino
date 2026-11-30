import './env';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './setup-app';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Запити приходять через проксі (rewrite Next.js, хостинг) — справжній IP клієнта в X-Forwarded-For.
  app.set('trust proxy', process.env.TRUST_PROXY ?? 'loopback');
  setupApp(app);
  // Браузер ходить через rewrite Next.js (/api/* → сюди), тож CORS потрібен лише для локальних експериментів.
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', credentials: true });
  await app.listen(process.env.PORT ?? 3001);
}
void bootstrap();
