import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import {
  CAR_SLOT,
  buildStrip,
  deriveStops,
  evaluate,
  hashServerSeed,
  spin,
  type Grid,
  type SlotSymbol,
} from '../src';
import { simulate } from '../scripts/simulate';

/**
 * Сітка 3×5 без жодного виграшу: на барабанах 1 і 2 немає спільних символів,
 * тож жодна лінія не набирає 3 в ряд. Точкові заміни — через overrides "row,reel".
 */
function grid(overrides: Record<string, SlotSymbol> = {}): Grid {
  const filler: SlotSymbol[][] = [
    ['WRENCH', 'HATCHBACK', 'WRENCH', 'HATCHBACK', 'WRENCH'],
    ['WHEEL', 'SUV', 'WHEEL', 'SUV', 'WHEEL'],
    ['FUEL', 'SPORTSCAR', 'FUEL', 'SPORTSCAR', 'FUEL'],
  ];
  for (const [key, sym] of Object.entries(overrides)) {
    const [row, reel] = key.split(',').map(Number);
    filler[row][reel] = sym;
  }
  return filler;
}

const middleRow = (syms: SlotSymbol[]) =>
  grid(Object.fromEntries(syms.map((s, reel) => [`1,${reel}`, s])));

describe('evaluate', () => {
  it('сітка-заповнювач нічого не платить', () => {
    const ev = evaluate(CAR_SLOT, grid());
    expect(ev.lineWins).toEqual([]);
    expect(ev.scatterMultiplier).toBe(0);
  });

  it('5 спорткарів у середньому ряду платять ×1000 на лінії 0', () => {
    const ev = evaluate(CAR_SLOT, middleRow(Array(5).fill('SPORTSCAR')));
    expect(ev.lineWins).toContainEqual({ line: 0, symbol: 'SPORTSCAR', count: 5, multiplier: 1000 });
  });

  it('Wild продовжує лінію', () => {
    const ev = evaluate(CAR_SLOT, middleRow(['SUV', 'WILD', 'SUV', 'WILD', 'HATCHBACK']));
    expect(ev.lineWins).toContainEqual({ line: 0, symbol: 'SUV', count: 4, multiplier: 80 });
  });

  it('Wild на початку лінії підхоплює перший звичайний символ', () => {
    const ev = evaluate(CAR_SLOT, middleRow(['WILD', 'WILD', 'HATCHBACK', 'FUEL', 'SUV']));
    expect(ev.lineWins).toContainEqual({ line: 0, symbol: 'HATCHBACK', count: 3, multiplier: 15 });
  });

  it('серія Wild платить як Wild, якщо це вигідніше', () => {
    const ev = evaluate(CAR_SLOT, middleRow(['WILD', 'WILD', 'WILD', 'WILD', 'WRENCH']));
    expect(ev.lineWins).toContainEqual({ line: 0, symbol: 'WILD', count: 4, multiplier: 500 });
  });

  it('Scatter не замінюється Wild і обриває лінію', () => {
    const ev = evaluate(CAR_SLOT, middleRow(['SCATTER', 'WILD', 'WILD', 'SUV', 'SUV']));
    expect(ev.lineWins.find((w) => w.line === 0)).toBeUndefined();
  });

  it('3 Scatter будь-де: виплата ×2 від ставки і 10 free spins', () => {
    const ev = evaluate(CAR_SLOT, grid({ '0,0': 'SCATTER', '2,2': 'SCATTER', '1,4': 'SCATTER' }));
    expect(ev.scatterCount).toBe(3);
    expect(ev.scatterMultiplier).toBe(2);
    expect(ev.freeSpinsAwarded).toBe(10);
  });

  it('кілька ліній можуть виграти одночасно', () => {
    const g = grid({
      '0,0': 'SUV', '0,1': 'SUV', '0,2': 'SUV',
      '1,0': 'FUEL', '1,1': 'FUEL', '1,2': 'FUEL',
    });
    const lines = evaluate(CAR_SLOT, g).lineWins.map((w) => `${w.line}:${w.symbol}`);
    expect(lines).toEqual(expect.arrayContaining(['0:FUEL', '1:SUV']));
  });
});

describe('provably fair RNG', () => {
  it('hashServerSeed — це SHA-256', () => {
    expect(hashServerSeed('abc')).toBe(createHash('sha256').update('abc').digest('hex'));
  });

  it('однакові seeds + nonce дають однаковий результат', () => {
    const input = { serverSeed: 's', clientSeed: 'c', nonce: 42, bet: 100 };
    expect(spin(input)).toEqual(spin(input));
  });

  it('інший nonce дає інші стопи', () => {
    const lens = [40, 40, 40, 40, 40];
    expect(deriveStops('s', 'c', 1, lens)).not.toEqual(deriveStops('s', 'c', 2, lens));
  });

  it('стопи рівномірно розподілені', () => {
    const n = 7;
    const counts = Array(n).fill(0);
    for (let i = 0; i < 70_000; i++) counts[deriveStops('s', 'c', i, [n])[0]]++;
    for (const c of counts) expect(Math.abs(c - 10_000)).toBeLessThan(400);
  });
});

describe('spin', () => {
  it('ставка має ділитися на кількість ліній', () => {
    expect(() => spin({ serverSeed: 's', clientSeed: 'c', nonce: 0, bet: 15 })).toThrow(RangeError);
  });

  it('free spin множить виграш на ×2', () => {
    // шукаємо виграшний оберт і порівнюємо його з тим самим у режимі free spin
    for (let nonce = 0; ; nonce++) {
      const base = spin({ serverSeed: 's', clientSeed: 'c', nonce, bet: 20 });
      if (base.totalWin === 0) continue;
      const free = spin({ serverSeed: 's', clientSeed: 'c', nonce, bet: 20, freeSpin: true });
      expect(free.totalWin).toBe(base.totalWin * 2);
      break;
    }
  });
});

describe('config', () => {
  it('buildStrip зберігає кількість кожного символу', () => {
    const strip = buildStrip({ WRENCH: 5, SCATTER: 1, WILD: 2 });
    expect(strip).toHaveLength(8);
    expect(strip.filter((s) => s === 'WILD')).toHaveLength(2);
  });

  it('на одному барабані не може бути двох Scatter у вікні 3 ряди', () => {
    for (const strip of CAR_SLOT.reels) {
      expect(strip.filter((s) => s === 'SCATTER')).toHaveLength(1);
    }
  });

  it('RTP ≈ 96% (500k обертів, фіксований seed)', () => {
    const r = simulate(500_000, 'rtp-test-seed');
    expect(r.rtp).toBeGreaterThan(0.94);
    expect(r.rtp).toBeLessThan(0.985);
  }, 30_000);
});
