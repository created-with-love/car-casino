import { DashIcon, type DashIconName } from "./DashIcons";

/**
 * Фон теми «Check Engine»: нічна дорога крізь лобове скло і приладова панель —
 * тахометр і спідометр, стрілки яких «газують», та лампочки помилок, що хаотично блимають.
 * Лише CSS transform/opacity; вимикається при prefers-reduced-motion. Чисто декоративний.
 */

const LIGHTS: { name: DashIconName; delay: number; dur: number }[] = [
  { name: "engine", delay: 0, dur: 2.6 },
  { name: "battery", delay: 1.3, dur: 3.4 },
  { name: "temp", delay: 0.6, dur: 2.2 },
  { name: "tire", delay: 2.1, dur: 4.1 },
  { name: "fuel", delay: 0.9, dur: 3.1 },
  { name: "washer", delay: 1.7, dur: 3.7 },
  { name: "hazard", delay: 0.3, dur: 1.4 },
];

function Gauge({ label, max, className, needleClass }: { label: string; max: number; className: string; needleClass: string }) {
  const ticks = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <defs>
        <radialGradient id={`face-${label}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#151827" />
          <stop offset="1" stopColor="#06070c" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill={`url(#face-${label})`} stroke="#2a2f45" strokeWidth="3" />
      <circle cx="100" cy="100" r="90" fill="none" stroke="#ffb300" strokeOpacity="0.15" strokeWidth="1" />
      {/* шкала від -120° до +120° */}
      {ticks.map((i) => {
        const a = ((-120 + i * 24) * Math.PI) / 180;
        const red = i >= 9;
        return (
          <g key={i}>
            <line
              x1={100 + Math.sin(a) * 72}
              y1={100 - Math.cos(a) * 72}
              x2={100 + Math.sin(a) * 86}
              y2={100 - Math.cos(a) * 86}
              stroke={red ? "#ff3b30" : "#e8ecff"}
              strokeOpacity={red ? 0.9 : 0.55}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <text
              x={100 + Math.sin(a) * 58}
              y={104 - Math.cos(a) * 58}
              fill={red ? "#ff3b30" : "#c9cfe8"}
              fillOpacity="0.6"
              fontSize="11"
              textAnchor="middle"
              fontFamily="monospace"
            >
              {Math.round((max / 10) * i)}
            </text>
          </g>
        );
      })}
      <text x="100" y="140" fill="#ffb300" fillOpacity="0.7" fontSize="12" textAnchor="middle" fontFamily="monospace">
        {label}
      </text>
      <g className={needleClass} style={{ transformOrigin: "100px 100px" }}>
        <line x1="100" y1="100" x2="100" y2="26" stroke="#ff3b30" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="100" r="9" fill="#1c2033" stroke="#ff3b30" strokeWidth="2" />
    </svg>
  );
}

export function DashBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* небо й дорога крізь лобове скло */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(900px 380px at 50% 46%, rgba(255,179,0,0.14), transparent 70%)," +
            "linear-gradient(180deg, #05060b 0%, #0a0d1a 40%, #0d0f18 58%, #050508 100%)",
        }}
      />
      <div className="absolute inset-x-[-50%] top-[46%] h-[60%] opacity-70">
        <div className="bg-road dash-road h-full w-full" />
      </div>

      {/* приладова панель */}
      <div className="absolute inset-x-0 bottom-0 h-[34%] min-h-[220px]">
        <div
          className="absolute inset-0 rounded-t-[50%_30%]"
          style={{
            background:
              "repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0 4px, rgba(0,0,0,0.25) 4px 8px)," +
              "linear-gradient(180deg, #14151c 0%, #08080c 100%)",
            boxShadow: "0 -20px 60px rgba(0,0,0,0.9), inset 0 2px 0 rgba(255,255,255,0.06)",
          }}
        />
        <div className="absolute inset-x-0 top-[8%] flex items-start justify-center gap-[6vw] px-4 opacity-80">
          <Gauge label="RPM ×1000" max={8} className="h-[min(26vh,220px)] w-[min(26vh,220px)]" needleClass="needle-rpm" />
          {/* лампочки помилок */}
          <div className="mt-[4%] grid grid-cols-4 gap-x-4 gap-y-3 text-2xl sm:text-3xl">
            {LIGHTS.map((l) => (
              <span key={l.name} className="dash-light" style={{ animationDelay: `${l.delay}s`, animationDuration: `${l.dur}s` }}>
                <DashIcon name={l.name} />
              </span>
            ))}
            <span className="dash-light font-mono text-xs leading-8 text-amber-300" style={{ animationDuration: "1.8s" }}>
              CHECK
            </span>
          </div>
          <Gauge label="KM/H" max={240} className="hidden h-[min(26vh,220px)] w-[min(26vh,220px)] sm:block" needleClass="needle-speed" />
        </div>
      </div>
      {/* затемнення для читабельності */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,5,8,0.25)_0%,rgba(5,5,8,0.6)_70%,rgba(5,5,8,0.8)_100%)]" />
    </div>
  );
}
