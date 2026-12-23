/**
 * What the follow lens costs each step, in boxes looked at: a count no slow
 * machine can change. It runs sixty times a second in every room.
 */
import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import type { SolidBox } from './clearance.ts';
import { newFollow, stepFollow } from './followLens.ts';
import { middles, UPRIGHT, Walk } from './walkThrough.testkit.ts';

describe('what the lens costs', () => {
  it('looks at no more boxes than it must, in the middle and at worst', () => {
    let looked = 0;
    /* A box's top is read once for every line that is tried against it. */
    const counted = (box: SolidBox): SolidBox => ({
      ...box,
      get top(): number {
        looked += 1;
        return box.top;
      },
    });
    const start = { x: 5.8, z: 5.5, facing: 0 };
    const walk = new Walk(FLAT_3B, start, UPRIGHT);
    const spots = middles(FLAT_3B);
    for (const { x, z } of spots) walk.to(x, z, true);
    const room = { ...walk.room, boxes: walk.room.boxes.map(counted) };
    const lens = newFollow();
    const costs = walk.frames.map(({ x, z }, i) => {
      looked = 0;
      stepFollow(lens, room, {
        x,
        y: 0,
        z,
        arm: 2.8,
        tilt: 14,
        fov: 55,
        widest: 75,
        aspect: UPRIGHT,
        leans: 0,
        handTurn: 0,
        his: false,
        extraTurn: 0,
        others: [],
        seconds: 1 / 60,
        placed: i === 0,
      });
      return looked;
    });
    walk.done();
    const sorted = costs.sort((a, b) => a - b);
    const at = (share: number): number => sorted[Math.floor(share * (sorted.length - 1))] ?? 0;
    /* Measured 23 December: 76 000 and 285 000, and at 0.44 ms no dearer than before it looked ahead. */
    expect(at(0.5)).toBeGreaterThan(0);
    expect(at(0.5)).toBeLessThan(100_000);
    expect(at(1)).toBeLessThan(380_000);
  }, 60_000);
});
