/**
 * Новорічний фон: зимова ніч, північне сяйво, місяць, сани Санти,
 * засніжені пагорби з ялинками, гірлянда й снігопад. Лише CSS transform/opacity;
 * вимикається при prefers-reduced-motion. Чисто декоративний.
 */

// Детерміновані «випадкові» значення, щоб сервер і клієнт малювали однаково
const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const STARS = Array.from({ length: 60 }, (_, i) => ({
  left: rnd(i, 1) * 100,
  top: rnd(i, 2) * 45,
  size: 1 + rnd(i, 3) * 2,
  delay: rnd(i, 4) * 4,
}));

const FLAKES = Array.from({ length: 70 }, (_, i) => ({
  left: rnd(i, 5) * 100,
  size: 4 + rnd(i, 6) * 10,
  duration: 9 + rnd(i, 7) * 14,
  delay: -rnd(i, 8) * 20,
  sway: 10 + rnd(i, 9) * 40,
  opacity: 0.35 + rnd(i, 10) * 0.6,
  glyph: i % 4 === 0 ? "❄" : "•",
}));

const BULBS = ["#ff3b4e", "#ffd34d", "#35c26b", "#4dc3ff", "#ff7ad9"];

function Tree({ x, h, shade }: { x: number; h: number; shade: string }) {
  const w = h * 0.55;
  return (
    <g transform={`translate(${x} ${300 - h})`}>
      <polygon points={`${w / 2},0 ${w},${h * 0.45} 0,${h * 0.45}`} fill={shade} />
      <polygon points={`${w / 2},${h * 0.2} ${w * 1.1},${h * 0.75} ${-w * 0.1},${h * 0.75}`} fill={shade} />
      <polygon points={`${w / 2},${h * 0.45} ${w * 1.2},${h} ${-w * 0.2},${h}`} fill={shade} />
      {/* сніг на гілках */}
      <polygon points={`${w / 2},0 ${w * 0.62},${h * 0.1} ${w * 0.38},${h * 0.1}`} fill="#eaf6ff" opacity="0.85" />
    </g>
  );
}

export function WinterBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* небо */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(1000px 420px at 30% 18%, rgba(53,194,107,0.22), transparent 70%)," +
            "radial-gradient(900px 380px at 70% 12%, rgba(77,195,255,0.2), transparent 70%)," +
            "linear-gradient(180deg, #040818 0%, #0a1634 45%, #13234d 70%, #0b1530 100%)",
        }}
      />
      {/* північне сяйво */}
      <div className="aurora absolute -inset-x-1/4 top-[4%] h-[38%] opacity-60" />
      {/* зірки */}
      {STARS.map((s, i) => (
        <span
          key={i}
          className="twinkle absolute rounded-full bg-white"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
        />
      ))}
      {/* місяць */}
      <div
        className="absolute right-[8%] top-[10%] h-24 w-24 rounded-full sm:h-32 sm:w-32"
        style={{
          background: "radial-gradient(circle at 35% 35%, #ffffff, #e9f3ff 45%, #bcd6f5 100%)",
          boxShadow: "0 0 60px 18px rgba(200,225,255,0.35), 0 0 140px 40px rgba(120,170,255,0.18)",
        }}
      />
      {/* сани Санти */}
      <div className="sleigh absolute left-0 top-[16%] whitespace-nowrap text-3xl sm:text-4xl" style={{ filter: "drop-shadow(0 0 12px rgba(255,255,255,0.5))" }}>
        🦌🦌🛷🎅
      </div>
      {/* пагорби з ялинками */}
      <svg className="absolute inset-x-0 bottom-0 h-[38%] w-full" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
        <path d="M0 170 C200 110 380 150 560 120 C760 90 950 150 1200 110 V300 H0Z" fill="#1b2d5a" />
        {[60, 150, 260, 880, 980, 1090].map((x, i) => (
          <Tree key={x} x={x} h={110 + (i % 3) * 30} shade="#0e2a3a" />
        ))}
        <path d="M0 220 C220 180 420 230 640 200 C860 170 1020 230 1200 200 V300 H0Z" fill="#d9ecff" opacity="0.9" />
        <path d="M0 250 C260 225 480 265 720 245 C940 228 1080 262 1200 248 V300 H0Z" fill="#f4faff" />
        {[330, 420, 700, 780].map((x, i) => (
          <Tree key={x} x={x} h={70 + (i % 2) * 25} shade="#123b31" />
        ))}
      </svg>
      {/* гірлянда під хедером */}
      <svg className="absolute inset-x-0 top-14 h-10 w-full" viewBox="0 0 1200 40" preserveAspectRatio="none">
        <path d="M0 4 Q75 30 150 4 T300 4 T450 4 T600 4 T750 4 T900 4 T1050 4 T1200 4" fill="none" stroke="#2b3a5c" strokeWidth="2" />
      </svg>
      <div className="absolute inset-x-0 top-14 flex h-10 justify-between px-[2%]">
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className="bulb mt-[14px] h-2.5 w-2.5 rounded-full"
            style={{
              background: BULBS[i % BULBS.length],
              color: BULBS[i % BULBS.length],
              animationDelay: `${(i % 5) * 0.35}s`,
              transform: `translateY(${Math.sin((i / 23) * Math.PI * 8) * 7}px)`,
            }}
          />
        ))}
      </div>
      {/* снігопад */}
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake absolute top-0 select-none text-white"
          style={
            {
              left: `${f.left}%`,
              fontSize: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s, ${f.duration / 3}s`,
              animationDelay: `${f.delay}s, ${f.delay}s`,
              "--sway": `${f.sway}px`,
            } as React.CSSProperties
          }
        >
          {f.glyph}
        </span>
      ))}
      {/* затемнення для читабельності */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(4,8,24,0.25)_0%,rgba(4,8,24,0.6)_70%,rgba(4,8,24,0.8)_100%)]" />
    </div>
  );
}
