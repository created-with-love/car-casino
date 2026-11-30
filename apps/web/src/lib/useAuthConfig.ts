"use client";

import { useEffect, useState } from "react";

export interface AuthConfig {
  googleClientId: string | null;
  turnstileSiteKey: string | null;
}

let cached: Promise<AuthConfig> | null = null;

/** Публічні налаштування входу з API (Google client id, Turnstile site key). */
export function useAuthConfig() {
  const [config, setConfig] = useState<AuthConfig | null>(null);
  useEffect(() => {
    cached ??= fetch("/api/auth/config")
      .then((r) => (r.ok ? (r.json() as Promise<AuthConfig>) : Promise.reject(new Error(String(r.status)))))
      .catch(() => {
        cached = null;
        return { googleClientId: null, turnstileSiteKey: null };
      });
    void cached.then(setConfig);
  }, []);
  return config;
}

/** Завантажує зовнішній скрипт один раз. */
export function loadScript(src: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existing?.dataset.loaded) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = existing ?? document.createElement("script");
    s.src = src;
    s.async = true;
    s.addEventListener("load", () => {
      s.dataset.loaded = "1";
      resolve();
    });
    s.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)));
    if (!existing) document.head.appendChild(s);
  });
}
