"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

/** Звичайна відповідь швидша за це: прокинутий сервер ніколи не блимає лоадером. */
const SLOW_MS = 1_500;
const ATTEMPT_TIMEOUT_MS = 25_000;
/** Після цього здаємося й кажемо про це: лоадер ніколи не крутиться вічно. */
const GIVE_UP_MS = 180_000;
/** Render free засинає після 15 хв тиші; вкладка, що повернулася після довшої паузи, перевіряє знову. */
const STALE_MS = 10 * 60_000;

type Status = "idle" | "waking" | "down";

async function ping(): Promise<boolean> {
  try {
    // /api/health не чіпає БД: будимо лише API, а Neon може й далі спати.
    const res = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS) });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * API живе на безкоштовному Render: після 15 хв без запитів засинає і прокидається 30–60 с. Без пояснення це виглядає
 * як зависання. Компонент пінгує API при відкритті сторінки (і коли вкладка повертається після довгої паузи); якщо
 * відповідь повільна — накриває сторінку лоадером з поясненням і лічильником секунд. Зникає, щойно API відповів;
 * через 3 хв зупиняється і пропонує спробувати ще раз.
 */
export function ServerWake() {
  const { tr } = useI18n();
  const [status, setStatus] = useState<Status>("idle");
  const [startedAt, setStartedAt] = useState(0);
  const [, tick] = useState(0);
  const running = useRef(false);
  const lastOk = useRef(0);

  const check = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    const start = Date.now();
    setStartedAt(start);
    const slow = setTimeout(() => setStatus("waking"), SLOW_MS);
    try {
      while (Date.now() - start < GIVE_UP_MS) {
        if (await ping()) {
          lastOk.current = Date.now();
          setStatus("idle");
          return;
        }
        // Хост, що стартує, одразу відповідає 502/503: трохи чекаємо, а не засипаємо його запитами.
        await new Promise((r) => setTimeout(r, 2_000));
      }
      setStatus("down");
    } finally {
      clearTimeout(slow);
      running.current = false;
    }
  }, []);

  useEffect(() => {
    void check();
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastOk.current > STALE_MS) void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  useEffect(() => {
    if (status !== "waking") return;
    const id = setInterval(() => tick((n) => n + 1), 1_000);
    return () => clearInterval(id);
  }, [status]);

  if (status === "idle") return null;
  const seconds = Math.round((Date.now() - startedAt) / 1000);
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/85 px-6 text-center backdrop-blur-sm"
      role={status === "down" ? "alert" : "status"}
      aria-live="polite"
    >
      <div className="max-w-sm">
        {status === "waking" ? (
          <>
            <div className="mx-auto h-14 w-14 animate-spin rounded-full border-[3px] border-amber-400/20 border-t-amber-400 shadow-[0_0_30px_-6px_rgba(255,176,32,0.7)]" aria-hidden />
            <h2 className="font-display mt-6 text-2xl text-amber-200">{tr("Прогріваємо двигун сервера…", "Warming up the server…")}</h2>
            <p className="font-display mt-2 text-lg tabular-nums text-amber-400">
              {seconds} {tr("с", "s")}
            </p>
            <p className="mt-3 text-sm text-foreground/70">
              {tr(
                "Гра працює на безкоштовному хостингу: після 15 хвилин без гравців сервер засинає, а прокидається зазвичай за 30–60 секунд. Сторінка оживе сама, щойно він відповість.",
                "The game runs on free hosting: after 15 minutes without players the server sleeps, and it usually takes 30–60 seconds to wake up. The page comes back by itself as soon as it answers.",
              )}
            </p>
          </>
        ) : (
          <>
            <h2 className="font-display text-2xl text-amber-200">{tr("Сервер не відповідає", "The server is not answering")}</h2>
            <p className="mt-3 text-sm text-foreground/70">
              {tr(
                "Минуло 3 хвилини, а сервер так і не прокинувся. Можливо, у хостингу проблеми.",
                "Three minutes have passed and the server has not woken up. The hosting may be having trouble.",
              )}
            </p>
            <button
              className="btn-primary font-display mt-6 rounded-2xl px-6 py-3"
              onClick={() => {
                setStatus("waking");
                void check();
              }}
            >
              {tr("Спробувати ще раз", "Try again")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
