import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { langMiddleware } from './common/i18n';

/** Спільне налаштування для main.ts і e2e-тестів. */
export function setupApp(app: INestApplication) {
  app.use(cookieParser());
  app.use(langMiddleware);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
}
