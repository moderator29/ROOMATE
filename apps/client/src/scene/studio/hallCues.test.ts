import { expect, it } from 'vitest';
import { STAGE_HOME } from '@roomate/content';
import { createHallCues, lampAt, shuffleAt } from './hallCues.ts';

const { dip, box } = STAGE_HOME.alive;

it('dips the lamp for a hand-over and brings it back as the next one lands', () => {
  const cues = createHallCues();
  expect(lampAt(3, cues, dip)).toBe(1);
  cues.leavingAt = 10;
  expect(lampAt(10, cues, dip)).toBeCloseTo(1);
  expect(lampAt(10 + dip.out, cues, dip)).toBeCloseTo(dip.low);
  cues.landedAt = 10.4;
  expect(lampAt(10.4, cues, dip)).toBeCloseTo(dip.low);
  expect(lampAt(10.4 + dip.back, cues, dip)).toBeCloseTo(1);
});

it('never leaves the hall dark when the next raccoon is slow to load', () => {
  const cues = createHallCues();
  cues.leavingAt = 10;
  expect(lampAt(10 + dip.out + dip.wait + dip.back, cues, dip)).toBeCloseTo(1);
});

it('keeps the box of socks still between its shuffles', () => {
  expect(shuffleAt(0, box)).toBe(0);
  expect(shuffleAt(box.first + box.for / 2, box)).toBeCloseTo(0.5);
  expect(shuffleAt(box.first + box.for + 1, box)).toBe(0);
  expect(shuffleAt(box.first + box.every + box.for / 2, box)).toBeCloseTo(0.5);
});
