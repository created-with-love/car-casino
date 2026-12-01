"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import type { ThemeConfig } from "@/lib/theme-shared";

export type WinTier = "none" | "small" | "win" | "big" | "mega";

/** Рівень виграшу за множником від ставки. */
export function winTier(payout: number, bet: number): WinTier {
  if (payout <= 0) return "none";
  const x = payout / bet;
  if (x >= 20) return "mega";
  if (x >= 5) return "big";
  if (x > 1) return "win";
  return "small";
}

const TIER_TEXT: Record<Exclude<WinTier, "none" | "small">, { uk: string; en: string; cls: string }> = {
  win: { uk: "Виграш!", en: "Nice win!", cls: "from-emerald-300 to-lime-300" },
  big: { uk: "Великий виграш!", en: "Big win!", cls: "from-amber-200 via-amber-400 to-orange-500" },
  mega: { uk: "МЕГА ВИГРАШ!", en: "MEGA WIN!", cls: "from-yellow-200 via-pink-400 to-fuchsia-500" },
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let instance: import("canvas-confetti").CreateTypes | null = null;
let shapeFromText: typeof import("canvas-confetti").shapeFromText;
async function confettiModule() {
  const mod = (await import("canvas-confetti")).default;
  shapeFromText = mod.shapeFromText;
  return mod;
}
/**
 * Власний canvas і без Web Worker: воркер canvas-confetti створюється з blob:-URL,
 * а наш CSP це (правильно) забороняє.
 */
async function getConfetti() {
  if (instance) return instance;
  const { create } = await confettiModule();
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "60" });
  document.body.appendChild(canvas);
  instance = create(canvas, { resize: true, useWorker: false, disableForReducedMotion: true });
  return instance;
}

/** Конфеті з силою за рівнем; бібліотека вантажиться лише коли потрібна. */
async function fireConfetti(tier: WinTier, nitro: boolean, cfg: ThemeConfig) {
  if (prefersReducedMotion()) return;
  const confetti = await getConfetti();
  if (!shapeFromText) await confettiModule();
  const colors = nitro ? cfg.bonusConfetti : cfg.confetti;
  // Тематичні фігури (сніжинки тощо) разом зі звичайними конфеті
  const shapes = cfg.confettiShapes
    ? [...cfg.confettiShapes.map((text) => shapeFromText({ text, scalar: 2 })), "circle" as const, "square" as const]
    : undefined;
  // На вузьких екранах — удвічі менше частинок, щоб конфеті не засипало барабани
  const k = window.innerWidth < 640 ? 0.5 : 1;
  const n = (count: number) => Math.max(1, Math.round(count * k));
  const base = { colors, ...(shapes && { shapes, scalar: k < 1 ? 1.15 : 1.5 }) };

  if (tier === "win" || (nitro && tier !== "big" && tier !== "mega")) {
    confetti({ ...base, particleCount: n(70), spread: 70, startVelocity: 38, origin: { y: 0.55 } });
  }
  if (tier === "big") {
    confetti({ ...base, particleCount: n(90), angle: 60, spread: 60, startVelocity: 55, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: n(90), angle: 120, spread: 60, startVelocity: 55, origin: { x: 1, y: 0.7 } });
  }
  if (tier === "mega") {
    const end = Date.now() + 1800;
    const frame = () => {
      confetti({ ...base, particleCount: n(6), angle: 60, spread: 70, startVelocity: 60, origin: { x: 0, y: 0.75 } });
      confetti({ ...base, particleCount: n(6), angle: 120, spread: 70, startVelocity: 60, origin: { x: 1, y: 0.75 } });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
    for (let i = 0; i < 3; i++) {
      setTimeout(
        () =>
          confetti({
            ...base,
            particleCount: n(120),
            spread: 360,
            startVelocity: 35,
            ticks: 90,
            origin: { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.25 },
          }),
        i * 450,
      );
    }
  }
}

/** Плавний підрахунок числа від 0 до value. */
function CountUp({ value, duration, loc }: { value: number; duration: number; loc: string }) {
  const [n, setN] = useState(prefersReducedMotion() ? value : 0);
  useEffect(() => {
    if (prefersReducedMotion()) return setN(value);
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{n.toLocaleString(loc)}</>;
}

/**
 * Шар ефектів над барабанами для одного результату (id змінюється на кожен оберт):
 * цифра, що вилітає, банер рівня, конфеті, повідомлення про Нітро.
 */
export function WinFx({
  id,
  payout,
  bet,
  freeSpinsAwarded,
  onShake,
}: {
  id: string;
  payout: number;
  bet: number;
  freeSpinsAwarded: number;
  onShake: () => void;
}) {
  const { tr, loc, lang } = useI18n();
  const { cfg } = useTheme();
  const tier = winTier(payout, bet);
  const nitro = freeSpinsAwarded > 0;
  const [bannerVisible, setBannerVisible] = useState(true);
  const fired = useRef<string | null>(null);

  useEffect(() => {
    if (fired.current === id) return;
    fired.current = id;
    setBannerVisible(true);
    if (tier === "win" || tier === "big" || tier === "mega" || nitro) void fireConfetti(tier, nitro, cfg);
    if (tier === "big" || tier === "mega" || nitro) onShake();
    const t = setTimeout(() => setBannerVisible(false), tier === "mega" ? 3200 : tier === "big" || nitro ? 2400 : 1600);
    return () => clearTimeout(t);
  }, [id, tier, nitro, onShake, cfg]);

  if (tier === "none" && !nitro) return null;
  const banner = tier === "win" || tier === "big" || tier === "mega" ? TIER_TEXT[tier] : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-visible">
      {payout > 0 && (
        <div
          key={`float-${id}`}
          className={`float-win font-display absolute left-1/2 top-1/2 whitespace-nowrap text-emerald-300 ${
            tier === "small" ? "text-3xl" : tier === "win" ? "text-4xl" : "text-5xl"
          }`}
        >
          +{payout.toLocaleString(loc)}
        </div>
      )}
      {bannerVisible && (banner || nitro) && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="tier-banner flex max-w-[90%] flex-col items-center gap-0.5 rounded-2xl bg-black/60 px-4 py-2 text-center backdrop-blur-sm sm:gap-1 sm:rounded-3xl sm:px-6 sm:py-4">
            {nitro && (
              <span className="font-display bg-gradient-to-r from-yellow-300 via-orange-400 to-red-500 bg-clip-text text-3xl text-transparent sm:text-5xl">
                {cfg.bonusIcon} {lang === "uk" ? cfg.bonusShout.uk : cfg.bonusShout.en} {cfg.bonusIcon}
              </span>
            )}
            {nitro && (
              <span className="text-sm font-semibold text-orange-200">
                {tr(`+${freeSpinsAwarded} фріспінів, виграші ×2`, `+${freeSpinsAwarded} free spins, wins ×2`)}
              </span>
            )}
            {banner && (
              <span className={`font-display bg-gradient-to-r ${banner.cls} bg-clip-text text-transparent ${tier === "mega" ? "text-3xl sm:text-6xl" : "text-2xl sm:text-5xl"}`}>
                {tr(banner.uk, banner.en)}
              </span>
            )}
            {banner && (
              <span className="font-display text-xl text-white sm:text-3xl">
                +<CountUp value={payout} duration={tier === "mega" ? 1800 : 900} loc={loc} /> 🪙
                <span className="ml-2 text-base text-white/60">×{(payout / bet).toFixed(payout / bet >= 10 ? 0 : 1)}</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
