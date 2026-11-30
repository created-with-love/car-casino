"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { loadScript } from "@/lib/useAuthConfig";

interface GoogleId {
  accounts: {
    id: {
      initialize(o: {
        client_id: string;
        callback?: (r: { credential: string }) => void;
        ux_mode?: "popup" | "redirect";
        login_uri?: string;
      }): void;
      renderButton(el: HTMLElement, o: Record<string, unknown>): void;
    };
  };
}

const BUTTON_H = 44;
const MAX_W = 400;

/** Google Identity Services ініціалізуємо один раз на clientId (повторний initialize — джерело «стрибків»). */
let initializedFor: string | null = null;
let credentialHandler: ((credential: string) => void) | null = null;

const isTouch = () => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 640;

/** Заглушка такого ж розміру, як кнопка Google: тримає місце, поки вантажиться скрипт чи перемальовується iframe. */
export function GoogleSlotPlaceholder({ label }: { label?: string }) {
  return (
    <div
      aria-hidden
      className="flex h-full w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] text-sm text-neutral-400"
    >
      <svg width="18" height="18" viewBox="0 0 48 48" className="opacity-60">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </div>
  );
}

/**
 * «Увійти через Google». Без стрибків верстки: фіксований слот 44px із заглушкою під iframe,
 * нова кнопка (наприклад, після зміни мови) плавно проявляється поверх заглушки.
 * На сенсорних пристроях — redirect-режим (popup на мобільних лишає білу вкладку).
 */
export function GoogleButton({
  clientId,
  onSuccess,
  onError,
  onUnavailable,
}: {
  clientId: string;
  onSuccess: () => void;
  onError: (message: string) => void;
  /** Google не намалював кнопку (напр., origin не дозволений у Client ID) — блок краще сховати. */
  onUnavailable?: () => void;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const { lang, tr } = useI18n();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const cbs = useRef({ onSuccess, onError, onUnavailable, tr });
  cbs.current = { onSuccess, onError, onUnavailable, tr };

  // Обробник для popup-режиму — через ref, тож повторно ініціалізувати Google не треба
  credentialHandler = async (credential: string) => {
    setBusy(true);
    try {
      await api("/auth/google", { json: { credential } });
      cbs.current.onSuccess();
    } catch (e) {
      setBusy(false);
      cbs.current.onError(e instanceof Error ? e.message : cbs.current.tr("Не вдалося увійти через Google", "Could not sign in with Google"));
    }
  };

  useEffect(() => {
    let cancelled = false;
    let poll: ReturnType<typeof setInterval> | undefined;
    setShown(false);

    loadScript("https://accounts.google.com/gsi/client")
      .then(() => {
        const host = hostRef.current;
        if (cancelled || !host) return;
        const google = (window as unknown as { google: GoogleId }).google;
        if (initializedFor !== clientId) {
          google.accounts.id.initialize(
            isTouch()
              ? { client_id: clientId, ux_mode: "redirect", login_uri: `${window.location.origin}/api/auth/google/redirect` }
              : { client_id: clientId, ux_mode: "popup", callback: ({ credential }) => credentialHandler?.(credential) },
          );
          initializedFor = clientId;
        }
        const width = Math.min(slotRef.current?.offsetWidth || 320, MAX_W);
        google.accounts.id.renderButton(host, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "continue_with",
          locale: lang,
          width,
        });
        // Показуємо кнопку лише коли iframe Google справді має розмір (інакше лишається заглушка).
        // Персоналізована кнопка змінюється всередині того ж iframe — розмір слота не змінюється.
        const started = Date.now();
        poll = setInterval(() => {
          if (cancelled) return clearInterval(poll);
          const iframe = host.querySelector("iframe");
          if (iframe && iframe.getBoundingClientRect().height > 0) {
            clearInterval(poll);
            setTimeout(() => !cancelled && setShown(true), 150);
          } else if (Date.now() - started > 4000) {
            clearInterval(poll);
            cbs.current.onUnavailable?.();
          }
        }, 100);
      })
      .catch(() => cbs.current.onError(cbs.current.tr("Не вдалося завантажити вхід через Google", "Could not load Google sign-in")));

    return () => {
      cancelled = true;
      if (poll) clearInterval(poll);
    };
  }, [clientId, lang]);

  return (
    <div ref={slotRef} className="relative mx-auto w-full" style={{ height: BUTTON_H, maxWidth: MAX_W }}>
      <div className={`absolute inset-0 transition-opacity duration-300 ${shown ? "opacity-0" : "opacity-100"}`}>
        <GoogleSlotPlaceholder label={tr("Продовжити з Google", "Continue with Google")} />
      </div>
      {/*
        iframe Google світлий; при різних color-scheme браузер малює під ним білий фон —
        тому colorScheme: light на контейнері (сама кнопка темна, filled_black).
      */}
      <div
        ref={hostRef}
        style={{ colorScheme: "light" }}
        className={`absolute inset-0 flex items-center justify-center overflow-hidden transition-opacity duration-300 ${
          shown ? "opacity-100" : "opacity-0"
        } ${busy ? "pointer-events-none opacity-50" : ""}`}
      />
    </div>
  );
}
