import { describe, expect, it } from 'vitest';
import { STAGE_HOME } from '@roomate/content';
import { HallWalk } from './hallWalk.ts';

const { run } = STAGE_HOME;

function until(walk: HallWalk, done: () => boolean, frame = 1 / 60): number {
  let seconds = 0;
  while (!done() && seconds < 5) {
    walk.step(frame);
    seconds += frame;
  }
  return seconds;
}

describe('crossing the hall', () => {
  it('is through the door and readable within 400 ms, and on his mark within the second', () => {
    const walk = new HallWalk(run.from);
    walk.go(run.inBy, true);
    expect(until(walk, () => walk.x > 0.45)).toBeLessThan(0.4);
    const rest = until(walk, () => walk.arrived());
    expect(rest).toBeLessThan(0.75);
    expect(Math.hypot(walk.x, walk.z)).toBeLessThan(0.03);
  });

  it('brakes into the mark and ends facing the lens', () => {
    const walk = new HallWalk(run.from);
    walk.go(run.inBy, true);
    let last = 0;
    until(walk, () => {
      if (!walk.arrived()) last = walk.speed;
      return walk.arrived();
    });
    expect(last).toBeLessThan(1);
    until(walk, () => false, 1 / 60);
    expect(Math.abs(walk.heading)).toBeLessThan(0.01);
    expect(walk.speed).toBe(0);
  });

  it('is off an upright phone within 600 ms of being sent on', () => {
    const walk = new HallWalk([0, 0]);
    walk.go(run.outBy, false);
    expect(until(walk, () => walk.x < -1.45)).toBeLessThan(0.6);
  });

  it('never moves further in a frame than his speed allows, and walks the same line at any frame rate', () => {
    const quick = new HallWalk(run.from);
    const slow = new HallWalk(run.from);
    quick.go(run.inBy, true);
    slow.go(run.inBy, true);
    for (let i = 0; i < 30; i += 1) {
      const before = [quick.x, quick.z] as const;
      quick.step(1 / 60);
      expect(Math.hypot(quick.x - before[0], quick.z - before[1])).toBeLessThanOrEqual(
        run.speed / 60 + 1e-6,
      );
      if (i % 2 === 1) slow.step(1 / 30);
    }
    expect(quick.x).toBeCloseTo(slow.x, 2);
    expect(quick.z).toBeCloseTo(slow.z, 2);
  });

  it('can be sent somewhere else from wherever he has got to', () => {
    const walk = new HallWalk(run.from);
    walk.go(run.inBy, true);
    walk.step(0.3);
    walk.go(run.outBy, false);
    until(walk, () => walk.x < -2);
    expect(walk.x).toBeLessThan(-2);
  });
});
