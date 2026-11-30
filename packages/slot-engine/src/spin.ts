import { CAR_SLOT, type SlotConfig } from './config';
import { buildGrid, evaluate, type Grid, type LineWin } from './evaluate';
import { deriveStops } from './rng';

export interface SpinInput {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  /** Загальна ставка в мінімальних одиницях фішок; має ділитися на кількість ліній. */
  bet: number;
  /** Оберт у межах free spins «Нітро»: ставка не списується, виграш × freeSpinMultiplier. */
  freeSpin?: boolean;
}

export interface SpinResult {
  stops: number[];
  grid: Grid;
  lineWins: (LineWin & { win: number })[];
  scatterCount: number;
  scatterWin: number;
  freeSpinsAwarded: number;
  /** Загальний виграш (цілі мінімальні одиниці), уже з множником free spins. */
  totalWin: number;
}

/** Детермінований оберт: однакові seeds + nonce завжди дають однаковий результат. */
export function spin(input: SpinInput, config: SlotConfig = CAR_SLOT): SpinResult {
  const lines = config.paylines.length;
  if (!Number.isSafeInteger(input.bet) || input.bet <= 0 || input.bet % lines !== 0) {
    throw new RangeError(`bet must be a positive integer divisible by ${lines}`);
  }
  const lineBet = input.bet / lines;
  const mult = input.freeSpin ? config.scatter.freeSpinMultiplier : 1;

  const stops = deriveStops(
    input.serverSeed,
    input.clientSeed,
    input.nonce,
    config.reels.map((r) => r.length),
  );
  const grid = buildGrid(config, stops);
  const ev = evaluate(config, grid);

  const lineWins = ev.lineWins.map((w) => ({ ...w, win: w.multiplier * lineBet * mult }));
  const scatterWin = ev.scatterMultiplier * input.bet * mult;
  const totalWin = lineWins.reduce((s, w) => s + w.win, 0) + scatterWin;

  return {
    stops,
    grid,
    lineWins,
    scatterCount: ev.scatterCount,
    scatterWin,
    freeSpinsAwarded: ev.freeSpinsAwarded,
    totalWin,
  };
}
