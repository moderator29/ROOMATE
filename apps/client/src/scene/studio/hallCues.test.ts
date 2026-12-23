import { expect, it } from 'vitest';
import { STAGE_HOME } from '@roomate/content';
import { HALL_PLACES, createHallCues, feetOf, liftFeet, shuffleAt } from './hallCues.ts';

const { box } = STAGE_HOME.alive;

it('keeps the box of socks still between its shuffles', () => {
  expect(shuffleAt(0, box)).toBe(0);
  expect(shuffleAt(box.first + box.for / 2, box)).toBeCloseTo(0.5);
  expect(shuffleAt(box.first + box.for + 1, box)).toBe(0);
  expect(shuffleAt(box.first + box.every + box.for / 2, box)).toBeCloseTo(0.5);
});

it('leaves no foot shadow behind when a raccoon goes, and takes nobody else’s', () => {
  const cues = createHallCues();
  /* Nobody has stood here: every foot is far above the floor. */
  for (const foot of cues.feet) expect(foot.y).toBeGreaterThan(10);
  for (const foot of feetOf(cues, 0)) foot.set(0, 0.03, 0);
  for (const foot of feetOf(cues, 1)) foot.set(1, 0.03, 0);
  liftFeet(cues, 0);
  for (const foot of feetOf(cues, 0)) expect(foot.y).toBeGreaterThan(10);
  for (const foot of feetOf(cues, 1)) expect(foot.y).toBeCloseTo(0.03);
});

it('gives everybody who can be in the hall at once feet of his own', () => {
  const cues = createHallCues();
  const seen = new Set(
    Array.from({ length: HALL_PLACES }, (_, actor) => feetOf(cues, actor)).flat(),
  );
  expect(seen.size).toBe(cues.feet.length);
});
