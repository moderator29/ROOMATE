/**
 * The claim nothing tested: a ROOMATE day is the same length whatever the
 * frame rate. Two cadences, one wall-clock span, one hour at the end.
 */

import { describe, expect, it } from 'vitest';
import { CLOCK } from '@roomate/content';
import { createClock, tickClock, clockHour, clockMinute, hoursBetween } from './clock.js';
import { frameStepSeconds } from './stepper.js';

/** Runs `seconds` of wall clock through the loop at a given frame rate. */
function run(seconds: number, fps: number): ReturnType<typeof createClock> {
  const frame = 1 / fps;
  let clock = createClock(1, 8);
  for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += frame) {
    clock = tickClock(clock, frameStepSeconds(frame));
  }
  return clock;
}

describe('the day is the same length at any frame rate', () => {
  it('lands on the same hour at 60 and at 30 frames a second', () => {
    const fast = run(90 * 60, 60);
    const slow = run(90 * 60, 30);
    expect(clockHour(slow)).toBe(clockHour(fast));
    expect(clockMinute(slow)).toBe(clockMinute(fast));
    expect(slow.day).toBe(fast.day);
  });

  it('turns 90 real seconds into one sim hour, at either rate', () => {
    for (const fps of [60, 30]) {
      const after = run(CLOCK.secondsPerSimHour, fps);
      expect(hoursBetween(createClock(1, 8), after)).toBeCloseTo(1, 3);
    }
  });

  it('runs a whole sim day in the 36 real minutes the tuning promises', () => {
    const after = run(36 * 60, 60);
    expect(hoursBetween(createClock(1, 8), after)).toBeCloseTo(24, 2);
  });

  it('drops a stall rather than fast-forwarding the day on one frame', () => {
    // Ten minutes in a hidden tab, handed over in a single step. The loop
    // resets its stopwatch when the tab comes back; this is the guard for
    // when it does not, so the flat must not jump nearly seven sim hours.
    expect(frameStepSeconds(600)).toBe(CLOCK.maxFrameSeconds);
    const after = tickClock(createClock(1, 8), frameStepSeconds(600));
    expect(hoursBetween(createClock(1, 8), after)).toBeLessThan(0.01);
  });

  it('never runs backwards or on nonsense', () => {
    expect(frameStepSeconds(-5)).toBe(0);
    expect(frameStepSeconds(0)).toBe(0);
    expect(frameStepSeconds(Number.NaN)).toBe(0);
  });

  it('leaves a frame inside the clamp exactly as it was measured', () => {
    // 30 fps, our own floor: nothing about it is approximated.
    expect(frameStepSeconds(1 / 30)).toBeCloseTo(1 / 30, 10);
  });
});
