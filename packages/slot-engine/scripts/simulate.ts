import { randomBytes } from 'node:crypto';
import { CAR_SLOT, SYMBOLS, SYMBOL_INFO, spin, type SlotSymbol } from '../src';

/**
 * Монте-Карло симуляція RTP.
 * Використання: pnpm simulate [кількість обертів] [serverSeed]
 */
const N = Number(process.argv[2] ?? 1_000_000);
const serverSeed = process.argv[3] ?? randomBytes(32).toString('hex');
const clientSeed = 'simulator';
const BET = CAR_SLOT.paylines.length; // 1 фішка на лінію

export function simulate(n: number, seed: string) {
  let nonce = 0;
  let wagered = 0;
  let baseWin = 0;
  let freeWin = 0;
  let hits = 0;
  let bonusTriggers = 0;
  let maxWin = 0;
  const bySymbol: Record<string, number> = {};

  const play = (freeSpin: boolean) => {
    const r = spin({ serverSeed: seed, clientSeed, nonce: nonce++, bet: BET, freeSpin });
    for (const w of r.lineWins) bySymbol[w.symbol] = (bySymbol[w.symbol] ?? 0) + w.win;
    bySymbol.SCATTER = (bySymbol.SCATTER ?? 0) + r.scatterWin;
    return r;
  };

  for (let i = 0; i < n; i++) {
    wagered += BET;
    const r = play(false);
    let roundWin = r.totalWin;
    baseWin += r.totalWin;
    let pending = r.freeSpinsAwarded;
    if (pending > 0) bonusTriggers++;
    while (pending > 0) {
      pending--;
      const f = play(true);
      roundWin += f.totalWin;
      freeWin += f.totalWin;
      pending += f.freeSpinsAwarded; // ретригер
    }
    if (roundWin > 0) hits++;
    maxWin = Math.max(maxWin, roundWin);
  }

  return {
    spins: n,
    rtp: (baseWin + freeWin) / wagered,
    baseRtp: baseWin / wagered,
    freeSpinsRtp: freeWin / wagered,
    hitFrequency: hits / n,
    bonusFrequency: bonusTriggers / n,
    maxWinX: maxWin / BET,
    bySymbol: Object.fromEntries(
      Object.entries(bySymbol).map(([s, w]) => [s, w / wagered]),
    ) as Partial<Record<SlotSymbol, number>>,
  };
}

if (require.main === module) {
  const t = Date.now();
  const r = simulate(N, serverSeed);
  const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
  console.log(`Car Slot — ${N.toLocaleString('en')} обертів (${((Date.now() - t) / 1000).toFixed(1)} c)`);
  console.log(`serverSeed: ${serverSeed}\n`);
  console.log(`RTP:               ${pct(r.rtp)}`);
  console.log(`  базова гра:      ${pct(r.baseRtp)}`);
  console.log(`  free spins:      ${pct(r.freeSpinsRtp)}`);
  console.log(`Hit frequency:     ${pct(r.hitFrequency)}`);
  console.log(`Бонус «Нітро»:     1 на ${Math.round(1 / r.bonusFrequency)} обертів`);
  console.log(`Макс. виграш:      ×${r.maxWinX.toFixed(1)} від ставки\n`);
  console.log('Внесок у RTP по символах:');
  for (const s of SYMBOLS) {
    const v = r.bySymbol[s];
    if (v) console.log(`  ${SYMBOL_INFO[s].emoji}  ${s.padEnd(10)} ${pct(v)}`);
  }
}
