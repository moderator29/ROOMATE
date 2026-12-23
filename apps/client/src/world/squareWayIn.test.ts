/** From the lights he cuts across the corner to the fountain, running: nothing upright stands in that way. */

import { describe, expect, it } from 'vitest';
import { squareObjects } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';

/** Either side of the line he runs, metres: room for him and for the camera behind him. */
const WAY_M = 1.2;
const TALL_M = 1.2;

describe('the way into the square', () => {
  const { square } = MARKET_ROW_LAYOUT;
  if (square === null) throw new Error('no square');
  const things = squareObjects(square);
  const fountain = things.find(({ kind }) => kind === 'fountain');
  if (fountain === undefined) throw new Error('no fountain');
  const east = square.x + square.width;

  it.each([
    ['south', square.z + square.depth],
    ['north', square.z],
  ] as const)('is free from the %s corner by the road', (_side, z) => {
    const [dx, dz] = [fountain.x - east, fountain.z - z];
    const long = Math.hypot(dx, dz);
    const inTheWay = things
      /* The bandstand is where the north way leads past, and he sees it from the road. */
      .filter(({ kind, height }) => height > TALL_M && kind !== 'fountain' && kind !== 'bandstand')
      .filter((one) => {
        const [px, pz] = [one.x - east, one.z - z];
        const along = (px * dx + pz * dz) / long;
        const across = Math.abs(px * dz - pz * dx) / long;
        /* A tree is its trunk; anything else is as wide as it is. */
        const half = one.kind === 'park-tree' ? 0.2 : Math.max(one.width, one.depth) / 2;
        return along > 0 && along < long - fountain.width && across < half + WAY_M;
      })
      .map(({ id }) => id);
    expect(inTheWay).toEqual([]);
  });
});
