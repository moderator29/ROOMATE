import { describe, expect, it } from 'vitest';
import { SPIN_ENTRANTS, SPIN_POOL, SPIN_TOTAL_WEIGHT, weightOf } from '@roomate/content';
import { drawFrom, oddsOf } from './draw.js';

/**
 * The draw and the real cast, together.
 *
 * `draw.test.ts` proves the arithmetic on invented tables. This file proves
 * the shipping table: that every raccoon in `SPIN_POOL` can actually come
 * out, and that the numbers the odds screen prints are the numbers the draw
 * produces. A weight or an ordering change that orphans somebody fails here.
 */

function digestFor(i: number): string {
  // A spread of 256-bit values, built without crypto so the sim stays pure.
  let hex = '';
  let x = BigInt(i) * 0x9e3779b97f4a7c15n + 0x165667b19e3779f9n;
  for (let word = 0; word < 4; word += 1) {
    x = (x * 0x2545f4914f6cdd1dn + 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
    hex += x.toString(16).padStart(16, '0');
  }
  return hex;
}

describe('the shipping pool', () => {
  it('can deal every raccoon in it', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60_000 && seen.size < SPIN_POOL.length; i += 1) {
      seen.add(drawFrom([...SPIN_ENTRANTS], digestFor(i)));
    }
    expect([...seen].sort()).toEqual([...SPIN_POOL.map((entry) => entry.id)].sort());
  });

  it('deals nobody who is not in it', () => {
    const allowed = new Set<string>(SPIN_POOL.map((entry) => entry.id));
    for (let i = 0; i < 2_000; i += 1) {
      expect(allowed.has(drawFrom([...SPIN_ENTRANTS], digestFor(i)))).toBe(true);
    }
  });

  it('lands on the odds the roster advertises', () => {
    const runs = 60_000;
    const counts = new Map<string, number>();
    for (let i = 0; i < runs; i += 1) {
      const id = drawFrom([...SPIN_ENTRANTS], digestFor(i));
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const odds = oddsOf([...SPIN_ENTRANTS]);
    for (const entry of SPIN_POOL) {
      const want = odds.get(entry.id) ?? 0;
      const got = (counts.get(entry.id) ?? 0) / runs;
      // Three standard deviations of a binomial at this sample size, with a
      // floor so the rare band is not held to an impossible tolerance.
      const slack = Math.max(3 * Math.sqrt((want * (1 - want)) / runs), 0.004);
      expect(Math.abs(got - want), `${entry.id} came out ${(got * 100).toFixed(2)}%`).toBeLessThan(
        slack,
      );
    }
  });

  it('agrees with the weights the content package publishes', () => {
    const odds = oddsOf([...SPIN_ENTRANTS]);
    for (const entry of SPIN_POOL) {
      expect(odds.get(entry.id)).toBeCloseTo(weightOf(entry.rarity) / SPIN_TOTAL_WEIGHT, 10);
    }
  });
});
