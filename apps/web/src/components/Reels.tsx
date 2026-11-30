"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { CAR_SLOT, SYMBOL_INFO, type Grid, type SlotSymbol } from "@car-casino/slot-engine/browser";

const ROWS = CAR_SLOT.rows;

/** Тривалість обертання барабана i (мс): кожен наступний зупиняється пізніше. */
export const reelDuration = (i: number) => 700 + i * 220;
export const TOTAL_SPIN_MS = reelDuration(CAR_SLOT.reels.length - 1) + 80;

function Reel({
  index,
  symbols,
  spinId,
  winRows,
}: {
  index: number;
  symbols: SlotSymbol[];
  spinId: number;
  winRows: Set<number>;
}) {
  // Стрічка зверху вниз: [нові 3] + [випадкові символи] + [попередні 3].
  // Анімація зсуває її вниз, доки зверху не стануть нові символи.
  const [strip, setStrip] = useState<SlotSymbol[]>(symbols);
  const prev = useRef<SlotSymbol[]>(symbols);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || spinId === 0) return;
    const source = CAR_SLOT.reels[index];
    const filler = Array.from({ length: 14 + index * 4 }, () => source[Math.floor(Math.random() * source.length)]);
    const next = [...symbols, ...filler, ...prev.current];
    prev.current = symbols;
    setStrip(next);

    const startPct = ((next.length - ROWS) / next.length) * 100;
    el.style.transition = "none";
    el.style.transform = `translateY(-${startPct}%)`;
    void el.offsetHeight; // reflow, щоб стартова позиція застосувалася до transition
    el.style.transition = `transform ${reelDuration(index)}ms cubic-bezier(0.25, 0.9, 0.35, 1.06)`;
    el.style.transform = "translateY(0)";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);

  return (
    <div className="relative h-[calc(3*var(--cell))] overflow-hidden rounded-xl bg-gradient-to-b from-neutral-900 via-neutral-800 to-neutral-900">
      <div ref={ref} className="will-change-transform">
        {strip.map((s, i) => (
          <div
            key={i}
            className={`m-1 flex h-[calc(var(--cell)-0.5rem)] items-center justify-center rounded-lg text-[calc(var(--cell)*0.55)] ${
              i < ROWS && winRows.has(i) ? "win-cell bg-amber-500/20" : ""
            }`}
            title={SYMBOL_INFO[s].label}
          >
            {SYMBOL_INFO[s].emoji}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/60 to-transparent" />
    </div>
  );
}

/** grid[row][reel]; winCells — множина "row,reel". */
export function Reels({ grid, spinId, winCells }: { grid: Grid; spinId: number; winCells: Set<string> }) {
  return (
    <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-amber-500/30 bg-black/50 p-2 [--cell:3.75rem] sm:gap-2 sm:p-3 sm:[--cell:6rem]">
      {CAR_SLOT.reels.map((_, reel) => (
        <Reel
          key={reel}
          index={reel}
          spinId={spinId}
          symbols={grid.map((row) => row[reel])}
          winRows={new Set(Array.from({ length: ROWS }, (_, r) => r).filter((r) => winCells.has(`${r},${reel}`)))}
        />
      ))}
    </div>
  );
}
