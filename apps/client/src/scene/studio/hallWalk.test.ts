import { describe, expect, it } from 'vitest';
import { STAGE_HOME } from '@roomate/content';
import { HallWalk } from './hallWalk.ts';

const { run, boxes, wall, door } = STAGE_HOME;
/** How far his tail reaches behind him, and half its width: the longest of the cast. */
const tail = 0.55;
const tailHalf = 0.13;

const comingIn = (): HallWalk => new HallWalk(run.from, -Math.PI / 2, true);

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
    const walk = comingIn();
    walk.go(run.inBy, true);
    /* All of him inside an upright phone's right-hand edge, a metre off at the wall. */
    const seen = until(walk, () => walk.x + 0.24 < 1);
    expect(seen).toBeLessThan(0.32);
    const rest = until(walk, () => {
      expect(walk.x + 0.24, 'he goes out of the picture again').toBeLessThan(1);
      return walk.arrived();
    });
    expect(rest).toBeLessThan(0.7);
    expect(Math.hypot(walk.x, walk.z)).toBeLessThan(0.03);
  });

  it('brakes into the mark and ends facing the lens', () => {
    const walk = comingIn();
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
    const quick = comingIn();
    const slow = comingIn();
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
    const walk = comingIn();
    walk.go(run.inBy, true);
    walk.step(0.3);
    walk.go(run.outBy, false);
    until(walk, () => walk.x < -2);
    expect(walk.x).toBeLessThan(-2);
  });

  it('keeps the two of them clear of each other as one leaves and the next comes in', () => {
    const next = comingIn();
    const last = new HallWalk([0, 0]);
    next.go(run.inBy, true);
    last.go(run.outBy, false);
    let nearest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 90; i += 1) {
      next.step(1 / 60);
      last.step(1 / 60);
      nearest = Math.min(nearest, Math.hypot(next.x - last.x, next.z - last.z));
    }
    expect(nearest).toBeGreaterThan(run.berth * 2);
  });

  it('takes nobody through a box, nor through the wall beside the door', () => {
    /** How far a point is outside a box on the floor, turned as it stands. */
    const clear = (x: number, z: number): number =>
      Math.min(
        ...boxes.map((box) => {
          const [dx, dz] = [x - box.at[0], z - box.at[1]];
          const [c, s] = [Math.cos(box.turn), Math.sin(box.turn)];
          return Math.hypot(
            Math.max(0, Math.abs(dx * c - dz * s) - box.size[0] / 2),
            Math.max(0, Math.abs(dx * s + dz * c) - box.size[2] / 2),
          );
        }),
      );
    for (const [walk, path, stops] of [
      [comingIn(), run.inBy, true],
      [new HallWalk([0, 0]), run.outBy, false],
    ] as const) {
      walk.go(path, stops);
      for (let i = 0; i < 90; i += 1) {
        walk.step(1 / 60);
        /* On his mark he stands beside his boxes; on the move he gives them room. */
        if (walk.speed > 1) expect(clear(walk.x, walk.z)).toBeGreaterThan(run.berth);
        /* All of him, from his nose to the end of his tail, clears the doorposts. */
        for (let back = -0.15; back <= tail; back += 0.05) {
          const x = walk.x - Math.sin(walk.heading) * back;
          const z = walk.z - Math.cos(walk.heading) * back;
          if (z > wall.z || z < wall.z - wall.thick) continue;
          expect(Math.abs(x - door.x), `${String(back)} m behind him`).toBeLessThan(
            door.width / 2 - tailHalf,
          );
        }
      }
    }
  });
});
