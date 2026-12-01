"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { SymbolGlyph } from "./SymbolGlyph";
import {
  CAR_SLOT,
  type Grid,
  type LineSymbol,
  type SlotSymbol,
} from "@car-casino/slot-engine/browser";

const ROWS = CAR_SLOT.rows;
const REELS = CAR_SLOT.reels.length;

/** Тривалість обертання барабана i (мс): кожен наступний зупиняється пізніше. */
export const reelDuration = (i: number) => 900 + i * 260;
export const TOTAL_SPIN_MS = reelDuration(REELS - 1) + 120;
/** Скільки триває показ усіх виграшних клітинок і кожної лінії окремо. */
const ALL_PHASE_MS = 1800;
const LINE_MS = 1700;

export interface ReelsWin {
  lines: { line: number; symbol: LineSymbol; count: number; win: number }[];
  /** Клітинки Scatter, якщо вони платять або запускають бонус. */
  scatterCells: string[];
}

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Reel({
  index,
  symbols,
  spinId,
  isWin,
  dim,
  settled,
}: {
  index: number;
  symbols: SlotSymbol[];
  spinId: number;
  isWin: (row: number) => boolean;
  dim: boolean;
  settled: boolean;
}) {
  const { sym } = useTheme();
  // Стрічка зверху вниз: [нові 3] + [символи з реальної стрічки барабана] + [попередні 3].
  const [strip, setStrip] = useState<SlotSymbol[]>(symbols);
  const prev = useRef<SlotSymbol[]>(symbols);
  const stripRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = stripRef.current;
    if (!el || spinId === 0) return;
    const source = CAR_SLOT.reels[index];
    const filler = Array.from({ length: 16 + index * 4 }, () => source[Math.floor(Math.random() * source.length)]);
    const next = [...symbols, ...filler, ...prev.current];
    prev.current = symbols;
    setStrip(next);
    if (reducedMotion()) return;

    const duration = reelDuration(index);
    const startPct = ((next.length - ROWS) / next.length) * 100;
    // Пружна зупинка: легкий переліт і повернення
    el.animate([{ transform: `translateY(-${startPct}%)` }, { transform: "translateY(0)" }], {
      duration,
      easing: "cubic-bezier(0.18, 0.85, 0.3, 1.12)",
    });
    // Розмиття в русі на швидкій фазі
    el.animate(
      [
        { filter: "blur(0px)" },
        { filter: "blur(3px) brightness(1.15)", offset: 0.12 },
        { filter: "blur(2.5px)", offset: 0.68 },
        { filter: "blur(0px)" },
      ],
      { duration: duration * 0.92 },
    );
    // «Удар» зупинки: спалах барабана
    reelRef.current?.animate(
      [
        { boxShadow: "inset 0 0 0 0 rgba(255,176,32,0)", transform: "scaleY(1)" },
        { boxShadow: "inset 0 0 22px 2px rgba(255,176,32,0.55)", transform: "scaleY(1.015)", offset: 0.35 },
        { boxShadow: "inset 0 0 0 0 rgba(255,176,32,0)", transform: "scaleY(1)" },
      ],
      { duration: 320, delay: duration - 60 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);

  return (
    <div
      ref={reelRef}
      className="relative h-[calc(3*var(--cell-h))] overflow-hidden rounded-xl bg-gradient-to-b from-[#15112a] via-[#211b3a] to-[#15112a] shadow-[inset_0_0_18px_rgba(0,0,0,0.85)]"
    >
      <div ref={stripRef} className="will-change-transform">
        {strip.map((s, i) => {
          const visible = i < ROWS;
          const win = visible && isWin(i);
          return (
            <div
              key={i}
              className={`reel-cell relative m-1 flex h-[calc(var(--cell-h)-0.5rem)] items-center justify-center rounded-xl ${
                win ? `win-cell ${settled ? "win-settled" : ""}` : visible && dim ? "dim-cell" : ""
              }`}
              title={sym(s).label}
            >
              <span className={`sym text-[calc(var(--cell)*0.55)] leading-none ${win ? (settled ? "sym-win-settled" : "sym-win") : ""}`}>
                <SymbolGlyph sym={sym(s)} />
              </span>
            </div>
          );
        })}
      </div>
      {/* скляний відблиск барабана */}
      <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-b from-white/10 via-transparent to-black/40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/70 to-transparent" />
    </div>
  );
}

/**
 * Барабани + показ виграшу як у справжніх слотах: спершу світяться всі виграшні клітинки,
 * далі по черзі «малюється» кожна виграшна лінія з підписом.
 */
export function Reels({ grid, spinId, win }: { grid: Grid; spinId: number; win: ReelsWin | null }) {
  const { tr, loc } = useI18n();
  const { sym } = useTheme();
  const lines = useMemo(() => win?.lines ?? [], [win]);
  // Показ виграшу — один раз, без нескінченного циклу:
  // -1 = усі виграшні клітинки; 0..n-1 = кожна лінія по черзі; settled = спокійний фінал.
  const [active, setActive] = useState(-1);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    setActive(-1);
    setSettled(false);
    if (!win) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const n = win.lines.length;
    // з однією лінією окремий показ не потрібен — вона й так уся підсвічена
    const showLines = n > 1;
    if (showLines) {
      for (let i = 0; i < n; i++) timers.push(setTimeout(() => setActive(i), ALL_PHASE_MS + i * LINE_MS));
    }
    const end = ALL_PHASE_MS + (showLines ? n * LINE_MS : n === 1 ? LINE_MS : 0);
    timers.push(
      setTimeout(() => {
        setActive(-1);
        setSettled(true);
      }, end),
    );
    return () => timers.forEach(clearTimeout);
  }, [win]);

  const cells = useMemo(() => {
    const set = new Set<string>();
    const add = (l: ReelsWin["lines"][number]) =>
      CAR_SLOT.paylines[l.line].slice(0, l.count).forEach((row, reel) => set.add(`${row},${reel}`));
    if (active >= 0 && lines[active]) add(lines[active]);
    else {
      lines.forEach(add);
      win?.scatterCells.forEach((c) => set.add(c));
    }
    return set;
  }, [active, lines, win]);

  const activeLine = settled ? null : active >= 0 ? lines[active] : lines.length === 1 ? lines[0] : null;
  const hasWin = cells.size > 0;

  return (
    <div className="reels-frame">
      <div className="relative rounded-[1.4rem] bg-[#0b0914] p-1.5 sm:p-3">
        {/* На мобільному клітинки займають усю ширину й трохи витягнуті вгору; на десктопі — квадрати 6rem */}
        <div className="grid grid-cols-5 gap-1 [--cell-h:clamp(var(--cell),calc((100dvh-21rem)/3),calc(var(--cell)*1.75))] [--cell:min(calc((100vw-3rem)/5),6rem)] sm:gap-2 sm:[--cell-h:6rem] sm:[--cell:6rem]">
          {Array.from({ length: REELS }, (_, reel) => (
            <Reel
              key={reel}
              index={reel}
              spinId={spinId}
              symbols={grid.map((row) => row[reel])}
              isWin={(row) => cells.has(`${row},${reel}`)}
              settled={settled}
              dim={hasWin}
            />
          ))}
        </div>

        {/* лінія виграшу, що «малюється» через барабани */}
        {activeLine && (
          <svg
            key={`${spinId}-${active}`}
            className="pointer-events-none absolute left-1.5 top-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)] sm:left-3 sm:top-3 sm:h-[calc(100%-1.5rem)] sm:w-[calc(100%-1.5rem)]"
            viewBox={`0 0 ${REELS * 100} ${ROWS * 100}`}
            preserveAspectRatio="none"
          >
            <polyline
              className="win-line"
              points={CAR_SLOT.paylines[activeLine.line]
                .slice(0, activeLine.count) // лише через виграшні клітинки
                .map((row, reel) => `${reel * 100 + 50},${row * 100 + 50}`)
                .join(" ")}
              fill="none"
              stroke="#22e58b"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
            />
          </svg>
        )}

        {activeLine && (
          <div
            key={`cap-${spinId}-${active}`}
            className="tier-banner absolute bottom-3 left-1/2 z-[5] -translate-x-1/2 whitespace-nowrap rounded-full border border-emerald-400/50 bg-black/75 px-3 py-1 text-xs font-semibold text-emerald-200 shadow-[0_0_18px_rgba(34,229,139,0.4)] backdrop-blur sm:text-sm"
          >
            {tr("Лінія", "Line")} {activeLine.line + 1} · <SymbolGlyph sym={sym(activeLine.symbol)} />×{activeLine.count} · +
            {activeLine.win.toLocaleString(loc)}
          </div>
        )}
      </div>
    </div>
  );
}
