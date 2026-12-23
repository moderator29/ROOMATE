import { describe, expect, it } from 'vitest';
import { STREET_KIT } from '@roomate/content';
import { benchPieces, benchSnow } from './streetBench.ts';

const pieces = benchPieces();
const topOf = (role: string): number =>
  Math.max(...pieces.filter((p) => p.role === role).map((p) => p.at[1] + p.size[1] / 2));

describe('the street bench, against a raccoon', () => {
  it('has a seat he can sit back on with his feet down: 0.30 m, never over 0.34', () => {
    expect(topOf('seat')).toBeCloseTo(0.3, 3);
    expect(STREET_KIT.bench.seatY).toBeLessThanOrEqual(0.34);
  });

  it('is no deeper than his thigh: the back meets him within 0.40 of the front edge', () => {
    const seat = pieces.filter((p) => p.role === 'seat');
    const front = Math.min(...seat.map((p) => p.at[2] - p.size[2] / 2));
    const back = Math.min(...pieces.filter((p) => p.role === 'back').map((p) => p.at[2]));
    expect(back - front).toBeLessThanOrEqual(0.4);
    expect(back - front).toBeGreaterThan(0.3);
  });

  it('puts the armrest at 0.48', () => {
    expect(topOf('arm')).toBeCloseTo(0.48, 3);
  });

  it('stands on the pavement: no piece starts in the air or goes under it', () => {
    const lowest = Math.min(...pieces.map((p) => p.at[1] - p.size[1] / 2));
    expect(lowest).toBeGreaterThanOrEqual(0);
    expect(lowest).toBeLessThan(0.02);
  });

  it('has its snow lying on the seat and along the top of the back, never in the air', () => {
    const snow = benchSnow();
    expect(snow).toHaveLength(4);
    const tops = pieces.map((p) => p.at[1] + (p.role === 'back' ? p.size[2] : p.size[1]) / 2);
    for (const { at, size } of snow) {
      const under = at[1] - size[1] / 2;
      expect(Math.min(...tops.map((top) => Math.abs(top - under)))).toBeLessThan(0.006);
    }
  });
});
