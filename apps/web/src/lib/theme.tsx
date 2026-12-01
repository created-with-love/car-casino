"use client";

import type { SlotSymbol } from "@car-casino/slot-engine/browser";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import { useI18n } from "./i18n";
import { THEME_CONFIG, THEME_COOKIE, THEMES, type Theme, type ThemeConfig } from "./theme-shared";

interface ThemeCtx {
  theme: Theme;
  cfg: ThemeConfig;
  setTheme: (t: Theme) => void;
  /** Іконка й назва символу в поточній темі та мові. */
  sym: (s: SlotSymbol) => { emoji: string; label: string; icon?: import("@/components/DashIcons").DashIconName };
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ initial, children }: { initial: Theme; children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(initial);
  const { lang } = useI18n();
  const router = useRouter();

  const setTheme = useCallback(
    (t: Theme) => {
      document.cookie = `${THEME_COOKIE}=${t}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.dataset.theme = t;
      setThemeState(t);
      router.refresh(); // серверні частини (фон, лобі) перемальовуються з новою темою
    },
    [router],
  );

  const cfg = THEME_CONFIG[theme];
  const sym = useCallback(
    (s: SlotSymbol) => ({
      emoji: cfg.symbols[s].emoji,
      icon: cfg.symbols[s].icon,
      label: lang === "uk" ? cfg.symbols[s].uk : cfg.symbols[s].en,
    }),
    [cfg, lang],
  );

  return <Ctx.Provider value={{ theme, cfg, setTheme, sym }}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const { lang } = useI18n();
  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  return (
    <>
    {/* мобільний: одна кнопка, що перемикає на наступну тему */}
    <button
      onClick={() => setTheme(next)}
      aria-label={(lang === "uk" ? "Тема: " : "Theme: ") + (lang === "uk" ? THEME_CONFIG[next].name.uk : THEME_CONFIG[next].name.en)}
      className="btn-ghost grid h-9 w-9 shrink-0 place-items-center rounded-xl text-base sm:hidden"
    >
      {THEME_CONFIG[theme].icon}
    </button>
    <div role="radiogroup" aria-label={lang === "uk" ? "Тема" : "Theme"} className="hidden shrink-0 rounded-lg border border-white/15 bg-white/5 p-0.5 sm:flex">
      {THEMES.map((t) => {
        const c = THEME_CONFIG[t];
        return (
          <button
            key={t}
            role="radio"
            aria-checked={theme === t}
            title={lang === "uk" ? c.name.uk : c.name.en}
            onClick={() => theme !== t && setTheme(t)}
            className={`grid h-7 w-7 place-items-center rounded-md text-sm transition ${
              theme === t ? "bg-white/90 shadow" : "opacity-60 grayscale hover:opacity-100 hover:grayscale-0"
            }`}
          >
            {c.icon}
          </button>
        );
      })}
    </div>
    </>
  );
}
