"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { loadScript } from "@/lib/useAuthConfig";

interface TurnstileApi {
  render(el: HTMLElement, o: Record<string, unknown>): string;
  remove(id: string): void;
}

/** Віджет Cloudflare Turnstile (безкоштовна перевірка на бота без «знайди світлофори»). */
export function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { lang } = useI18n();
  const cb = useRef(onToken);
  cb.current = onToken;

  useEffect(() => {
    let id: string | null = null;
    let cancelled = false;
    loadScript("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit").then(() => {
      if (cancelled || !ref.current) return;
      const ts = (window as unknown as { turnstile: TurnstileApi }).turnstile;
      id = ts.render(ref.current, {
        sitekey: siteKey,
        theme: "dark",
        language: lang,
        callback: (t: string) => cb.current(t),
        "expired-callback": () => cb.current(null),
        "error-callback": () => cb.current(null),
      });
    });
    return () => {
      cancelled = true;
      if (id) (window as unknown as { turnstile?: TurnstileApi }).turnstile?.remove(id);
    };
  }, [siteKey, lang]);

  return <div ref={ref} className="flex min-h-[65px] justify-center" />;
}
