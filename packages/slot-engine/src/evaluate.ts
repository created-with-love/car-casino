import type { SlotConfig } from './config';
import type { LineSymbol, SlotSymbol } from './symbols';

/** grid[row][reel] */
export type Grid = SlotSymbol[][];

export interface LineWin {
  line: number;
  symbol: LineSymbol;
  count: number;
  /** Множник від ставки на лінію (до множника free spins). */
  multiplier: number;
}

export interface Evaluation {
  lineWins: LineWin[];
  scatterCount: number;
  /** Множник від загальної ставки за Scatter. */
  scatterMultiplier: number;
  freeSpinsAwarded: number;
}

/** Видимі 3 ряди: символ на стопі — верхній ряд, далі по стрічці вниз (циклічно). */
export function buildGrid(config: SlotConfig, stops: number[]): Grid {
  return Array.from({ length: config.rows }, (_, row) =>
    config.reels.map((strip, reel) => strip[(stops[reel] + row) % strip.length]),
  );
}

function linePay(config: SlotConfig, symbol: LineSymbol, count: number): number {
  return count >= 3 ? (config.paytable[symbol][count as 3 | 4 | 5] ?? 0) : 0;
}

function evaluateLine(config: SlotConfig, symbols: SlotSymbol[]): Omit<LineWin, 'line'> | null {
  // Серія самих Wild зліва (вона може платити сама по собі).
  let wildRun = 0;
  while (wildRun < symbols.length && symbols[wildRun] === 'WILD') wildRun++;

  // Символ, який Wild замінює: перший не-Wild зліва.
  const target = symbols[wildRun];
  let best: Omit<LineWin, 'line'> | null = null;

  const wildPay = linePay(config, 'WILD', wildRun);
  if (wildPay > 0) best = { symbol: 'WILD', count: wildRun, multiplier: wildPay };

  if (target !== undefined && target !== 'SCATTER') {
    let count = wildRun;
    while (count < symbols.length && (symbols[count] === target || symbols[count] === 'WILD')) count++;
    const pay = linePay(config, target as LineSymbol, count);
    if (pay > (best?.multiplier ?? 0)) best = { symbol: target as LineSymbol, count, multiplier: pay };
  }
  return best;
}

export function evaluate(config: SlotConfig, grid: Grid): Evaluation {
  const lineWins: LineWin[] = [];
  config.paylines.forEach((rows, line) => {
    const win = evaluateLine(config, rows.map((row, reel) => grid[row][reel]));
    if (win) lineWins.push({ line, ...win });
  });

  const scatterCount = grid.flat().filter((s) => s === 'SCATTER').length;
  return {
    lineWins,
    scatterCount,
    scatterMultiplier: config.scatter.pays[scatterCount] ?? 0,
    freeSpinsAwarded:
      scatterCount >= config.scatter.freeSpinsMinCount ? config.scatter.freeSpinsAwarded : 0,
  };
}
