"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import { LANG_COOKIE, locale, pick, type Lang } from "./i18n-shared";

interface I18n {
  lang: Lang;
  tr: (uk: string, en: string) => string;
  /** Локаль для чисел і дат. */
  loc: string;
  setLang: (l: Lang) => void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  const router = useRouter();

  const setLang = useCallback(
    (l: Lang) => {
      // cookie бачать і Next (серверні сторінки), і API через first-party проксі
      document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l;
      setLangState(l);
      router.refresh();
    },
    [router],
  );

  const tr = useCallback((uk: string, en: string) => pick(lang, uk, en), [lang]);

  return <I18nContext.Provider value={{ lang, tr, loc: locale(lang), setLang }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <>
    {/* мобільний: одна кнопка, що перемикає мову */}
    <button
      onClick={() => setLang(lang === "en" ? "uk" : "en")}
      aria-label={lang === "en" ? "Українською" : "In English"}
      className="btn-ghost grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold sm:hidden"
    >
      {lang === "en" ? "EN" : "UA"}
    </button>
    <div role="radiogroup" aria-label="Language" className="hidden shrink-0 rounded-lg border border-white/15 bg-white/5 p-0.5 text-[11px] font-bold sm:flex">
      {(["en", "uk"] as const).map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={lang === l}
          onClick={() => lang !== l && setLang(l)}
          className={`rounded-md px-1.5 py-1 transition ${lang === l ? "bg-white text-black" : "text-neutral-400 hover:text-white"}`}
        >
          {l === "en" ? "EN" : "UA"}
        </button>
      ))}
    </div>
    </>
  );
}
