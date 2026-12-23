/**
 * He runs round the whole flat, room to room and round the furniture, on every
 * size it is played at. He is never out of the picture, or behind something,
 * for longer than half a second.
 */
import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { longest, lost, middles, Walk } from './walkThrough.testkit.ts';

const SIZES = [
  ['390x844', 390 / 844],
  ['360x740', 360 / 740],
  ['844x390', 844 / 390],
  ['1440x900', 1440 / 900],
] as const;

/** Round the coffee table, through the kitchen and along the hall. */
const ROUND = [
  [6, 2.4],
  [5.4, 3],
  [2.4, 2.4],
  [3, 0.6],
  [3, 1.4],
  [2.4, 2.4],
  [6, 2.4],
  [8.7, 2.6],
  [9, 4.2],
  [5.8, 5.5],
  [2.35, 5.5],
  [2.2, 6.8],
  [2.3, 4.4],
  [6.8, 5.4],
  [9.1, 4.2],
  [8.5, 3.7],
  [5.4, 3],
] as const;

describe.each(SIZES)('running all over 3B at %s', (_, aspect) => {
  it('never loses him for longer than half a second', () => {
    const rooms = middles(FLAT_3B).map(({ x, z }) => [x, z] as const);
    const walk = new Walk(FLAT_3B, { x: 5.4, z: 3, facing: 0 }, aspect);
    for (const [x, z] of [...ROUND, ...rooms, ...rooms.slice(0, -1).reverse()])
      expect(walk.to(x, z, true), `comes to ${String(x)}, ${String(z)}`).toBe(true);
    walk.done();
    const { s, where } = longest(walk.frames, lost);
    expect(s, where).toBeLessThan(0.3);
  }, 60_000);
});
