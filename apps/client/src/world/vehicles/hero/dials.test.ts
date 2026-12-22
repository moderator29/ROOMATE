import { describe, expect, it } from 'vitest';
import { readoutKph } from '@roomate/sim';
import { DIAL } from './cabinTextures.ts';
import { dialShares, needleTurn } from './heroCar.ts';

/** The figure a needle points at, read back off the print. */
const pointedAt = (speedMps: number): number =>
  ((-needleTurn(dialShares(speedMps, true).speed) - DIAL.fromRad) / DIAL.sweepRad) * DIAL.maxKph;

describe('the needle on the dial', () => {
  it('rests on zero in a car standing still and points at the figure on the panel', () => {
    expect(pointedAt(0)).toBeCloseTo(0);
    for (const speed of [1, 3.15, 8.4, 11.55, -2.5])
      expect(pointedAt(speed)).toBeCloseTo(readoutKph(speed));
  });

  it('has the revs at nothing with the engine off', () => {
    expect(dialShares(0, false).revs).toBe(0);
    expect(dialShares(0, true).revs).toBeGreaterThan(0);
  });
});
