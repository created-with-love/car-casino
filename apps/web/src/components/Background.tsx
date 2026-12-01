/**
 * Фон «нічна траса»: неонове небо, силует міста, рухома дорога-сітка,
 * лінії швидкості й силуети машин, що проїжджають. Лише CSS-анімації transform/opacity,
 * вимикаються при prefers-reduced-motion. Чисто декоративний (aria-hidden).
 */

import type { Theme } from "@/lib/theme-shared";
import { WinterBackground } from "./WinterBackground";
import { DashBackground } from "./DashBackground";

type CarKind = "sport" | "suv";

function CarSilhouette({ kind, color }: { kind: CarKind; color: string }) {
  const body =
    kind === "sport"
      ? "M10 58C10 48 18 44 30 42L70 38C84 26 104 18 130 18C152 18 168 24 186 36L214 40C226 42 232 48 232 56V60C232 63 230 64 227 64H206A20 20 0 0 0 166 64H76A20 20 0 0 0 36 64H14C11 64 10 62 10 58Z"
      : "M12 60V44C12 40 16 38 22 37L52 34L70 16H160C168 16 174 20 178 26L188 36L220 40C228 41 232 46 232 52V60C232 63 230 64 227 64H206A20 20 0 0 0 166 64H78A20 20 0 0 0 38 64H16C13 64 12 62 12 60Z";
  const windows =
    kind === "sport"
      ? ["M82 39C93 29 108 24 126 24V39Z", "M133 24C150 24 162 30 173 39H133Z"]
      : ["M74 20H110V35H58Z", "M116 20H158C164 20 168 24 171 30L175 35H116Z"];
  return (
    <svg viewBox="0 0 300 84" className="h-full w-full overflow-visible">
      <defs>
        <linearGradient id={`beam-${color}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff4c2" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff4c2" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* світло фар */}
      <path d="M230 46L300 30V66Z" fill={`url(#beam-${color})`} />
      <path d={body} fill="#0b0914" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {windows.map((d) => (
        <path key={d} d={d} fill={color} fillOpacity="0.18" />
      ))}
      <circle cx={kind === "sport" ? 56 : 58} cy="64" r="15" fill="#0b0914" stroke={color} strokeWidth="2" />
      <circle cx="186" cy="64" r="15" fill="#0b0914" stroke={color} strokeWidth="2" />
      <circle cx={kind === "sport" ? 56 : 58} cy="64" r="5" fill={color} fillOpacity="0.6" />
      <circle cx="186" cy="64" r="5" fill={color} fillOpacity="0.6" />
      <ellipse cx="228" cy="48" rx="4" ry="2.5" fill="#fff4c2" />
      <rect x="11" y="47" width="6" height="4" rx="1" fill="#ff3d5a" />
    </svg>
  );
}

const CARS: { kind: CarKind; color: string; dir: "right" | "left"; bottom: string; width: number; duration: number; delay: number; opacity: number }[] = [
  { kind: "sport", color: "#2de2e6", dir: "right", bottom: "6%", width: 260, duration: 16, delay: -4, opacity: 0.55 },
  { kind: "suv", color: "#ff3d81", dir: "left", bottom: "17%", width: 170, duration: 26, delay: -14, opacity: 0.4 },
  { kind: "sport", color: "#ffb020", dir: "right", bottom: "24%", width: 120, duration: 34, delay: -22, opacity: 0.3 },
  { kind: "sport", color: "#b46bff", dir: "left", bottom: "2%", width: 300, duration: 21, delay: -2, opacity: 0.35 },
];

// Детермінований «скайлайн», щоб сервер і клієнт малювали однаково
const SKYLINE = Array.from({ length: 34 }, (_, i) => {
  const h = 30 + ((i * 37) % 70) + (i % 5 === 0 ? 40 : 0);
  return { x: i * 30, w: 22 + ((i * 13) % 12), h };
});

const SPEED_LINES = [
  { top: "58%", w: 180, d: 2.6, delay: 0, c: "#ff3d81" },
  { top: "66%", w: 260, d: 2.1, delay: 1.1, c: "#2de2e6" },
  { top: "74%", w: 140, d: 3.2, delay: 0.5, c: "#ffb020" },
  { top: "82%", w: 300, d: 1.8, delay: 1.7, c: "#ffffff" },
  { top: "90%", w: 200, d: 2.4, delay: 0.9, c: "#ff3d81" },
];

function CarBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* небо */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(900px 420px at 50% 52%, rgba(255,61,129,0.35), transparent 70%)," +
            "radial-gradient(700px 500px at 85% 10%, rgba(45,226,230,0.16), transparent 70%)," +
            "radial-gradient(700px 500px at 10% 5%, rgba(180,107,255,0.2), transparent 70%)," +
            "linear-gradient(180deg, #0b0718 0%, #170a26 45%, #1c0a22 55%, #07060d 100%)",
        }}
      />
      {/* «сонце» на горизонті */}
      <div
        className="absolute left-1/2 top-[52%] h-[220px] w-[440px] -translate-x-1/2 -translate-y-full rounded-t-full opacity-50"
        style={{
          background: "linear-gradient(180deg, #ffd36b 0%, #ff7a3d 45%, #ff3d81 100%)",
          maskImage: "repeating-linear-gradient(180deg, black 0 14px, transparent 14px 20px)",
          WebkitMaskImage: "repeating-linear-gradient(180deg, black 0 14px, transparent 14px 20px)",
          filter: "blur(0.3px)",
        }}
      />
      {/* силует міста */}
      <svg
        className="absolute left-1/2 top-[52%] h-[140px] w-[1020px] -translate-x-1/2 -translate-y-full"
        viewBox="0 0 1020 140"
        preserveAspectRatio="xMidYMax slice"
      >
        {SKYLINE.map((b) => (
          <rect key={b.x} x={b.x} y={140 - b.h} width={b.w} height={b.h} fill="#0d0817" />
        ))}
        {SKYLINE.filter((_, i) => i % 3 === 0).map((b) => (
          <rect key={`w${b.x}`} x={b.x + 6} y={140 - b.h + 10} width="3" height="3" fill="#ffb020" opacity="0.7" />
        ))}
      </svg>
      {/* лінія горизонту */}
      <div className="absolute inset-x-0 top-[52%] h-px bg-gradient-to-r from-transparent via-pink-400 to-transparent opacity-80 [animation:neon-flicker_3s_infinite]" />
      {/* дорога */}
      <div className="absolute inset-x-[-50%] top-[52%] h-[100%]">
        <div className="bg-road h-full w-full" />
      </div>
      {/* лінії швидкості */}
      {SPEED_LINES.map((l, i) => (
        <div
          key={i}
          className="speed-line absolute left-0 h-[2px] rounded-full"
          style={{
            top: l.top,
            width: l.w,
            background: `linear-gradient(90deg, transparent, ${l.c})`,
            animationDuration: `${l.d}s`,
            animationDelay: `${l.delay}s`,
            opacity: 0.6,
          }}
        />
      ))}
      {/* машини */}
      {CARS.map((c, i) => (
        <div
          key={i}
          className={`absolute left-0 ${c.dir === "right" ? "car-right" : "car-left"}`}
          style={{
            bottom: c.bottom,
            width: c.width,
            height: c.width * 0.28,
            opacity: c.opacity,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
            filter: `drop-shadow(0 0 10px ${c.color})`,
          }}
        >
          <CarSilhouette kind={c.kind} color={c.color} />
        </div>
      ))}
      {/* затемнення для читабельності контенту */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,6,13,0.35)_0%,rgba(7,6,13,0.75)_70%,rgba(7,6,13,0.9)_100%)]" />
    </div>
  );
}

export function Background({ theme }: { theme: Theme }) {
  if (theme === "xmas") return <WinterBackground />;
  if (theme === "dash") return <DashBackground />;
  return <CarBackground />;
}
