import { describe, expect, it } from 'vitest';
import { TRAIN_RIDE } from '@roomate/content';
import { REACH, STATION_HALF_LENGTH, STRIP_CUTS, stripLengths } from './stripLengths.ts';

const [HIS_DOOR] = TRAIN_RIDE.places.doorway;
const longAll = (lengths: readonly (readonly [number, number])[]): number =>
  lengths.reduce((sum, [from, to]) => sum + to - from, 0);

describe('the rails and fences beside the line', () => {
  it('come in short lengths by the lens and never one much longer than it is far off', () => {
    for (const [from, to] of stripLengths(null)) {
      const away = Math.max(0, from - HIS_DOOR, HIS_DOOR - to);
      expect(to - from).toBeLessThanOrEqual(Math.max(6, away * 1.2));
    }
  });

  it('run the whole way with no gap', () => {
    const lengths = stripLengths(null);
    expect(lengths[0]?.[0]).toBe(-REACH);
    expect(lengths.at(-1)?.[1]).toBe(REACH);
    for (const [i, [from]] of lengths.entries()) if (i > 0) expect(from).toBe(lengths[i - 1]?.[1]);
  });

  it('leave out the station wherever it has slid to, and fit the room kept for them', () => {
    for (const stationX of [-1100, -500, -30, 0, 12.5, 300, 1000]) {
      const lengths = stripLengths(stationX);
      const [from, to] = [stationX - STATION_HALF_LENGTH, stationX + STATION_HALF_LENGTH];
      for (const [a, b] of lengths) expect(b <= from || a >= to).toBe(true);
      const hidden = Math.max(0, Math.min(REACH, to) - Math.max(-REACH, from));
      expect(longAll(lengths)).toBeCloseTo(2 * REACH - hidden, 0);
      expect(lengths.length).toBeLessThanOrEqual(STRIP_CUTS.length + 1);
    }
  });
});
