import { describe, expect, it } from 'vitest';
import { SIDESTEP, sidestep, type Walker } from './sidestep.ts';

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
const walker = (id: string, x: number, z: number, facing: number): Walker => ({
  id,
  x,
  z,
  floorY: 0,
  facing,
});
const gap = (a: Walker, b: Walker): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('sidestep', () => {
  it('lets two on one line pass shoulder to shoulder, neither through the other', () => {
    let last: number | undefined;
    for (let t = -3; t <= 3; t += 0.05) {
      const a = walker('a', t, 9.4, EAST);
      const b = walker('b', -t, 9.4, WEST);
      sidestep([a, b], []);
      expect(gap(a, b)).toBeGreaterThan(SIDESTEP.shoulderM - 0.02);
      /* And nobody hops: a step aside is walked. */
      if (last !== undefined) expect(Math.abs(a.z - last)).toBeLessThan(0.05);
      last = a.z;
      if (Math.abs(t) > 1.1) expect(a.z).toBeCloseTo(9.4);
    }
  });

  it('parts two going the same way, and goes right round somebody standing', () => {
    const [a, b] = [walker('a', 0, 9.4, EAST), walker('b', 0, 9.4, EAST)];
    sidestep([a, b], []);
    expect(gap(a, b)).toBeGreaterThan(SIDESTEP.shoulderM - 0.02);
    const past = walker('c', 0, 9.6, EAST);
    const still = walker('queue', 0, 9.2, EAST);
    sidestep([past], [still]);
    expect(still).toMatchObject({ x: 0, z: 9.2 });
    expect(gap(past, still)).toBeGreaterThan(SIDESTEP.shoulderM - 0.02);
  });

  it('moves nobody for somebody on another floor, or well out of the way', () => {
    const a = walker('a', 0, 9.4, EAST);
    sidestep([a, { ...walker('b', 0, 9.4, WEST), floorY: 5.5 }, walker('c', 0, 10.9, WEST)], []);
    expect(a).toMatchObject({ x: 0, z: 9.4 });
  });
});
