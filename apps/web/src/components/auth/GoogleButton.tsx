"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { loadScript } from "@/lib/useAuthConfig";

interface GoogleId {
  accounts: {
    id: {
      initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void;
      renderButton(el: HTMLElement, o: Record<string, unknown>): void;
    };
  };
}

/** «Увійти через Google» (Google Identity Services). ID token іде на наш API, де перевіряється підпис. */
export function GoogleButton({
  clientId,
  onSuccess,
  onError,
}: {
  clientId: string;
  onSuccess: () => void;
  onError: (message: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { lang, tr } = useI18n();
  const trRef = useRef(tr);
  trRef.current = tr;
  const [busy, setBusy] = useState(false);
  const cbs = useRef({ onSuccess, onError });
  cbs.current = { onSuccess, onError };

  useEffect(() => {
    let cancelled = false;
    loadScript("https://accounts.google.com/gsi/client")
      .then(() => {
        if (cancelled || !ref.current) return;
        const google = (window as unknown as { google: GoogleId }).google;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            setBusy(true);
            try {
              await api("/auth/google", { json: { credential } });
              cbs.current.onSuccess();
            } catch (e) {
              setBusy(false);
              cbs.current.onError(e instanceof Error ? e.message : trRef.current("Не вдалося увійти через Google", "Could not sign in with Google"));
            }
          },
        });
        google.accounts.id.renderButton(ref.current, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "continue_with",
          locale: lang,
          width: Math.min(ref.current.offsetWidth || 320, 400),
        });
      })
      .catch(() => cbs.current.onError(trRef.current("Не вдалося завантажити вхід через Google", "Could not load Google sign-in")));
    return () => {
      cancelled = true;
    };
  }, [clientId, lang]);

  // iframe Google світлий; при різних color-scheme браузер малює під ним білий фон.
  return (
    <div
      ref={ref}
      style={{ colorScheme: "light" }}
      className={`flex min-h-[44px] justify-center ${busy ? "pointer-events-none opacity-50" : ""}`}
    />
  );
}
