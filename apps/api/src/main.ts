import './env';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './setup-app';

/** TRUST_PROXY: "true" | число хопів | "loopback" / підмережі (див. Express "trust proxy"). */
function trustProxy(v = 'loopback'): boolean | number | string {
  if (v === 'true') return true;
  if (v === 'false') return false;
  return /^\d+$/.test(v) ? Number(v) : v;
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Запити приходять через проксі (rewrite Next.js, хостинг) — справжній IP клієнта в X-Forwarded-For.
  app.set('trust proxy', trustProxy(process.env.TRUST_PROXY));
  setupApp(app);
  // Браузер ходить через rewrite Next.js (/api/* → сюди), тож CORS потрібен лише для локальних експериментів.
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', credentials: true });
  await app.listen(process.env.PORT ?? 3001);
}
void bootstrap();
