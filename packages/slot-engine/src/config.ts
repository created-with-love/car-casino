import type { LineSymbol, SlotSymbol } from './symbols';

export interface SlotConfig {
  rows: number;
  /** Reel strips: послідовність символів на кожному барабані (циклічна). */
  reels: SlotSymbol[][];
  /** Множник від ставки на лінію за 3/4/5 однакових символів зліва направо. */
  paytable: Record<LineSymbol, Partial<Record<3 | 4 | 5, number>>>;
  /** Для кожної лінії: індекс рядка (0..rows-1) на кожному барабані. */
  paylines: number[][];
  scatter: {
    /** Множник від загальної ставки за N Scatter будь-де на екрані. */
    pays: Partial<Record<number, number>>;
    /** Мінімум Scatter для запуску free spins «Нітро». */
    freeSpinsMinCount: number;
    freeSpinsAwarded: number;
    /** Множник усіх виграшів під час free spins. */
    freeSpinMultiplier: number;
  };
}

/**
 * Будує reel strip з кількостей символів, рівномірно розподіляючи кожен символ
 * по барабану (детерміновано), щоб рідкісні символи не злипалися в купу.
 */
export function buildStrip(counts: Partial<Record<SlotSymbol, number>>): SlotSymbol[] {
  const entries: { symbol: SlotSymbol; pos: number }[] = [];
  const symbols = Object.keys(counts) as SlotSymbol[];
  symbols.forEach((symbol, si) => {
    const n = counts[symbol] ?? 0;
    for (let i = 0; i < n; i++) {
      // зсув на (si + 1) / (symbols.length + 1) розводить різні символи між собою
      entries.push({ symbol, pos: (i + (si + 1) / (symbols.length + 1)) / n });
    }
  });
  return entries.sort((a, b) => a.pos - b.pos).map((e) => e.symbol);
}

// 5×3, 20 ліній. Значення в розмітці: 0 = верхній ряд, 1 = середній, 2 = нижній.
export const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2],
  [0, 2, 0, 2, 0],
  [2, 0, 2, 0, 2],
  [0, 0, 1, 0, 0],
];

// Довжина ~40; на середніх барабанах (2–4) два Wild, на крайніх один.
const EDGE_REEL = { WRENCH: 8, WHEEL: 8, FUEL: 7, HATCHBACK: 6, SUV: 5, SPORTSCAR: 3, WILD: 1, SCATTER: 1 };
const MIDDLE_REEL = { ...EDGE_REEL, WILD: 2 };
const REEL_COUNTS: Partial<Record<SlotSymbol, number>>[] = [
  EDGE_REEL,
  MIDDLE_REEL,
  MIDDLE_REEL,
  MIDDLE_REEL,
  EDGE_REEL,
];

export const CAR_SLOT: SlotConfig = {
  rows: 3,
  reels: REEL_COUNTS.map(buildStrip),
  paytable: {
    WRENCH: { 3: 5, 4: 10, 5: 25 },
    WHEEL: { 3: 5, 4: 15, 5: 40 },
    FUEL: { 3: 10, 4: 25, 5: 75 },
    HATCHBACK: { 3: 15, 4: 45, 5: 125 },
    SUV: { 3: 25, 4: 80, 5: 250 },
    SPORTSCAR: { 3: 50, 4: 250, 5: 1000 },
    WILD: { 3: 100, 4: 500, 5: 2500 },
  },
  paylines: PAYLINES,
  scatter: {
    pays: { 3: 2, 4: 10, 5: 50 },
    freeSpinsMinCount: 3,
    freeSpinsAwarded: 10,
    freeSpinMultiplier: 2,
  },
};

/** Дозволені ставки (фішки); кожна ділиться на 20 ліній. */
export const BET_OPTIONS = [20, 40, 100, 200, 500, 1000] as const;
