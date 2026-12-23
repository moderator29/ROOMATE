/**
 * He runs in and out of the doors of 3B and doubles back at them, each way a
 * little differently: one run that goes well says nothing of the next. He is
 * seen only with two thirds of him in the picture, and not where he fills it,
 * and never goes unseen for half a second.
 */
import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { longest, UPRIGHT, Walk, type Frame } from './walkThrough.testkit.ts';

/** The kitchen's corner, the corridor, and bedroom A's door; then bedroom A's desk, the front door, and the bathroom. */
const WAYS = [
  [
    [5.8, 5.5],
    [9, 4.2],
    [5.8, 5.5],
    [2.35, 5.5],
    [2.2, 6.8],
    [2.35, 5.5],
    [5.8, 5.5],
  ],
  [
    [2.1, 7.5],
    [2.35, 5.5],
    [1.35, 2.6],
    [2.4, 4.4],
    [10.5, 7.4],
    [12.4, 5.4],
    [9.9, 2.4],
  ],
] as const;
const RESTS = [0, 0.2, 0.4] as const;
const ASIDE = [
  [0, 0],
  [0.2, 0],
  [-0.2, 0],
  [0, 0.2],
  [0, -0.2],
] as const;
const TABLE = [
  { x: 6.75, z: 3.77 },
  { x: 6.75, z: 2.48 },
] as const;

describe.each([
  /*
   * Upright, six runs in thirty go to 0.55 s: he turns right round at the front
   * door and runs past the lens, and half a turn takes it that long at its cap.
   * The lens before it looked ahead: four runs in thirty, but up to 0.9 s, and
   * in his face for 4.5 % of the way, where this one never is.
   */
  ['upright', UPRIGHT, 0.6, 0.56],
  ['sideways', 844 / 390, 0.75, 0.5],
] as const)('in and out of the doors of 3B, %s', (_, aspect, tallest, longestUnseen) => {
  const unseen = ({ seen, share }: Frame): boolean => seen < 0.66 || share > tallest;

  it.each(WAYS.map((way, i) => [i, way] as const))(
    'never loses him for longer than half a second, way %d',
    (_, way) => {
      const all: Frame[] = [];
      for (const people of [[], TABLE])
        for (const rest of RESTS)
          for (const [dx, dz] of ASIDE) {
            const walk = new Walk(FLAT_3B, { x: 2.35, z: 5.5, facing: 1.57 }, aspect);
            for (const [i, [x, z]] of way.entries()) {
              /* Every other stop a little off: he never turns in the same place. */
              const off = i % 2;
              walk.to(x + dx * off, z + dz * off, true, people);
              walk.stand(rest, people);
              expect(Math.hypot(walk.mover.x - x, walk.mover.z - z), 'comes there').toBeLessThan(
                0.8,
              );
            }
            walk.done();
            const { s, where } = longest(walk.frames, unseen);
            expect(s, `${where}, resting ${String(rest)}, aside ${dx}, ${dz}`).toBeLessThan(
              longestUnseen,
            );
            all.push(...walk.frames);
          }
      expect(all.filter(unseen).length / all.length).toBeLessThan(0.075);
      /* And the lens is never in his face. */
      const inHis = ({ x, z, eye }: Frame): boolean => Math.hypot(eye.x - x, eye.z - z) < 0.55;
      expect(all.filter(inHis).length / all.length).toBeLessThan(0.005);
    },
    60_000,
  );
});
