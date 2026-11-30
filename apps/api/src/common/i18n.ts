import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

export type Lang = 'en' | 'uk';
const storage = new AsyncLocalStorage<Lang>();

/** Мова запиту з cookie `lang` (ставить фронт); за замовчуванням англійська. */
export function langMiddleware(req: Request, _res: Response, next: NextFunction) {
  const lang: Lang = req.cookies?.lang === 'uk' ? 'uk' : 'en';
  storage.run(lang, next);
}

export const currentLang = (): Lang => storage.getStore() ?? 'en';

/** Рядок мовою поточного запиту. Порядок як на фронті: (укр, англ). */
export const tr = (uk: string, en: string) => (currentLang() === 'uk' ? uk : en);
