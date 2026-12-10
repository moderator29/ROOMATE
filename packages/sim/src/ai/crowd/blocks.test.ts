/**
 * Nobody stands inside a stall.
 *
 * The crowd walked through the market counters: eleven of ninety-seven
 * people were inside one at one in the afternoon, two of them stopped to
 * talk, which the afternoon crop showed as a head lying on the countertop.
 * The rings route round the stalls now and this is the last word.
 */

import { describe, expect, it } from 'vitest';
import { outOfBlocks, type CrowdBlock } from './ground.js';

const stall: CrowdBlock = { x: 10, z: -4, halfAlong: 1.6, halfThrough: 1.35, facing: 0 };

describe('keeping out of a block', () => {
  it('leaves somebody outside it exactly where they were', () => {
    expect(outOfBlocks([stall], 10, -8)).toEqual({ x: 10, z: -8 });
    expect(outOfBlocks([stall], 14, -4)).toEqual({ x: 14, z: -4 });
  });

  it('pushes somebody inside it out of the nearer face', () => {
    const out = outOfBlocks([stall], 10, -3.2);
    expect(out.z).toBeCloseTo(-4 + 1.35, 5);
    expect(out.x).toBeCloseTo(10, 5);
    const back = outOfBlocks([stall], 10, -4.9);
    expect(back.z).toBeCloseTo(-4 - 1.35, 5);
  });

  it('turns with the block it is given', () => {
    const turned: CrowdBlock = { ...stall, facing: Math.PI / 2 };
    const out = outOfBlocks([turned], 10.4, -4);
    expect(out.x).toBeCloseTo(10 + 1.35, 5);
    expect(out.z).toBeCloseTo(-4, 5);
  });

  it('does nothing at all when the ground has no blocks', () => {
    expect(outOfBlocks(undefined, 3, 7)).toEqual({ x: 3, z: 7 });
    expect(outOfBlocks([], 3, 7)).toEqual({ x: 3, z: 7 });
  });
});
