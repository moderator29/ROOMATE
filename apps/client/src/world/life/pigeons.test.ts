import { describe, expect, it } from 'vitest';
import { STREET_MOTION } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { squareFlocks, stepFlocks } from './pigeons.ts';
import { pigeonGeometry } from './Pigeons.tsx';

const P = STREET_MOTION.birds;

function run(
  flocks: ReturnType<typeof squareFlocks>,
  near: { x: number; z: number }[],
  from: number,
  seconds: number,
): number {
  let t = from;
  for (; t < from + seconds; t += 1 / 30) stepFlocks(flocks, near, t, 1 / 30);
  return t;
}

describe('pigeons on the square', () => {
  const square = MARKET_ROW_LAYOUT.square;

  it('has flocks of a few birds each, the same every load', () => {
    const flocks = squareFlocks(square, MARKET_ROW_LAYOUT.buildings);
    expect(square).not.toBeNull();
    expect(flocks.length).toBe(P.flocks);
    for (const flock of flocks) {
      expect(flock.birds.length).toBeGreaterThanOrEqual(P.perFlock[0]);
      expect(flock.birds.length).toBeLessThanOrEqual(P.perFlock[1]);
    }
    expect(squareFlocks(square, MARKET_ROW_LAYOUT.buildings)[0]?.birds[0]?.homeX).toBe(
      flocks[0]?.birds[0]?.homeX,
    );
    /* On the square itself, never on the road round it. */
    if (square === null) return;
    for (const bird of flocks.flatMap((flock) => flock.birds)) {
      expect(bird.homeX).toBeGreaterThan(square.x);
      expect(bird.homeX).toBeLessThan(square.x + square.width);
      expect(bird.homeZ).toBeGreaterThan(square.z);
      expect(bird.homeZ).toBeLessThan(square.z + square.depth);
      /* And never inside a building that stands on it. */
      for (const b of MARKET_ROW_LAYOUT.buildings) {
        const half = Math.max(b.width, b.depth) / 2;
        expect(Math.abs(bird.homeX - b.x) > half || Math.abs(bird.homeZ - b.z) > half).toBe(true);
      }
    }
  });

  it('peck on the ground while nobody comes near', () => {
    const flocks = squareFlocks(square);
    run(flocks, [{ x: 1e4, z: 1e4 }], 0, 10);
    for (const bird of flocks.flatMap((flock) => flock.birds)) {
      expect(bird.y).toBe(0);
      expect(bird.flap).toBe(0);
    }
    expect(flocks.flatMap((f) => f.birds).some((bird) => bird.peck > 0)).toBe(true);
  });

  it('lift off together when someone walks up, and come back once they have gone', () => {
    const flocks = squareFlocks(square);
    const flock = flocks[0];
    if (flock === undefined) throw new Error('no flock');
    let t = run(flocks, [{ x: flock.x + 1, z: flock.z }], 0, 2);
    expect(flock.mode).toBe('up');
    for (const bird of flock.birds) {
      expect(bird.y).toBeGreaterThan(1);
      expect(bird.flap).toBeGreaterThan(0.9);
    }
    /* Still there: they stay up. */
    t = run(flocks, [{ x: flock.x + 1, z: flock.z }], t, P.upS[1] + 2);
    expect(flock.mode).toBe('up');
    /* Gone: they land back where they were pecking. */
    run(flocks, [{ x: 1e4, z: 1e4 }], t, 20);
    expect(flock.mode).toBe('ground');
    for (const bird of flock.birds) {
      expect(bird.y).toBe(0);
      expect(Math.hypot(bird.x - bird.homeX, bird.z - bird.homeZ)).toBeLessThan(0.06);
    }
  });

  it('is a small, cheap bird with its wings marked to beat', () => {
    const geometry = pigeonGeometry();
    const triangles = geometry.getAttribute('position').count / 3;
    expect(triangles).toBeLessThan(400);
    const wing = geometry.getAttribute('aWing');
    let left = 0;
    let right = 0;
    for (let i = 0; i < wing.count; i += 1) {
      if (wing.getX(i) < -0.5) left += 1;
      if (wing.getX(i) > 0.5) right += 1;
    }
    expect(left).toBeGreaterThan(0);
    expect(right).toBe(left);
  });
});
