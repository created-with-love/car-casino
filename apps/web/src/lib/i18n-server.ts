import { cookies } from "next/headers";
import { LANG_COOKIE, parseLang, pick, type Lang } from "./i18n-shared";

/** Мова поточного запиту (cookie `lang`, за замовчуванням англійська). */
export async function getLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function getTr() {
  const lang = await getLang();
  return { lang, tr: (uk: string, en: string) => pick(lang, uk, en) };
}
