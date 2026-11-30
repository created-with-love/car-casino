export type Lang = "en" | "uk";
export const LANG_COOKIE = "lang";
export const DEFAULT_LANG: Lang = "en";
export const parseLang = (v: string | undefined | null): Lang => (v === "uk" ? "uk" : "en");
/** Обирає рядок за мовою. Порядок як у tarot-app: (укр, англ). */
export const pick = (lang: Lang, uk: string, en: string) => (lang === "uk" ? uk : en);
export const locale = (lang: Lang) => (lang === "uk" ? "uk-UA" : "en-US");
