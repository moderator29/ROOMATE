/**
 * The lens runs sixty times a second, and what each step leaves behind is
 * cleared away by a phone in one go, felt as a hitch. It used to leave a
 * quarter of a megabyte a step.
 */
import { memoryUsage } from 'node:process';
import { expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { newFollow, stepFollow, type FollowAsk } from './followLens.ts';
import { middles, UPRIGHT, Walk } from './walkThrough.testkit.ts';

const PER_STEP = 60_000;

it('leaves next to nothing behind', () => {
  const walk = new Walk(FLAT_3B, { x: 5.8, z: 5.5, facing: 0 }, UPRIGHT);
  for (const { x, z } of middles(FLAT_3B)) walk.to(x, z, true);
  const lens = newFollow();
  const ask: FollowAsk = {
    ...{
      arm: 2.8,
      tilt: 14,
      fov: 55,
      widest: 75,
      aspect: UPRIGHT,
      leans: 0,
      handTurn: 0,
      his: false,
    },
    ...{ x: 0, y: 0, z: 0, extraTurn: 0, others: [], seconds: 1 / 60, placed: true },
  };
  const run = (): void => {
    for (const { x, z } of walk.frames) {
      ask.x = x;
      ask.z = z;
      stepFollow(lens, walk.room, ask);
      ask.placed = false;
    }
  };
  /* Once for the engine to learn it, then in earnest. */
  run();
  run();
  let left = 0;
  let steps = 0;
  for (let i = 0; i < 4; i += 1)
    for (const { x, z } of walk.frames) {
      const before = memoryUsage().heapUsed;
      ask.x = x;
      ask.z = z;
      stepFollow(lens, walk.room, ask);
      /* A step in which the engine cleared up says nothing. */
      const more = memoryUsage().heapUsed - before;
      if (more < 0) continue;
      left += more;
      steps += 1;
    }
  walk.done();
  expect(steps).toBeGreaterThan(1000);
  expect(left / steps).toBeLessThan(PER_STEP);
}, 60_000);
