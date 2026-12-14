/**
 * A gym-goer uses the equipment the way the founder asked: walks up, lines
 * up, gets on, exercises, gets off, rests, moves on. Never two on one
 * treadmill, never a clip played off its mark.
 */

import { describe, expect, it } from 'vitest';
import { SPORTS_CENTRE_STAND_IN as HALL, activityById, type ActivityDef } from '@roomate/content';
import { createGoer, goerPose, stepGoer, type GoerState, type GoerWorld } from './gymGoer.ts';

function gym(): ActivityDef {
  const found = activityById('gym-workout');
  if (found === undefined) throw new Error('no gym');
  return found;
}

function world(): GoerWorld {
  return { activity: gym(), layout: HALL, taken: new Set<string>(), beatSeconds: 14 };
}

function run(
  w: GoerWorld,
  goers: GoerState[],
  seconds: number,
  each?: (g: GoerState[]) => void,
): GoerState[] {
  let now = goers;
  for (let t = 0; t < seconds; t += 0.05) {
    now = now.map((g) => stepGoer(w, g, 0.05));
    each?.(now);
  }
  return now;
}

describe('a gym-goer', () => {
  it('works round the stations in the order of the beats', () => {
    const w = world();
    const seen: string[] = [];
    run(w, [createGoer(w, { x: -16, z: 5.2 }, 0)], 14 * 7 + 300, ([g]) => {
      if (g === undefined) return;
      if (g.run.phase === 'loop' && seen[seen.length - 1] !== g.run.anchor) seen.push(g.run.anchor);
    });
    expect(seen.slice(0, gym().beats.length)).toEqual(gym().beats.map((b) => b.anchor));
  });

  it('is on the use spot, facing the anchor, whenever it is on the equipment', () => {
    const w = world();
    run(w, [createGoer(w, { x: -16, z: 5.2 }, 14)], 14 * 5, ([g]) => {
      if (g === undefined || g.anchorId === null) return;
      if (g.run.phase !== 'start' && g.run.phase !== 'loop' && g.run.phase !== 'stop') return;
      const anchor = HALL.anchors.find((a) => a.id === g.anchorId);
      expect(anchor).toBeDefined();
      if (anchor === undefined) return;
      expect(g.x).toBeCloseTo(anchor.use.x, 3);
      expect(g.z).toBeCloseTo(anchor.use.z, 3);
      const want = (anchor.use.facing * Math.PI) / 180;
      expect(
        Math.abs(Math.atan2(Math.sin(want - g.facing), Math.cos(want - g.facing))),
      ).toBeLessThan(1e-2);
    });
  });

  it('never shares a station, and waits when all of a kind are taken', () => {
    const w = world();
    /* Four goers on the same beat clock, three treadmills. */
    const goers = [0, 1, 2, 3].map((i) => createGoer(w, { x: -16 + i * 1.5, z: 5.2 }, 14));
    let sawWaiting = false;
    run(w, goers, 10, (now) => {
      const held = now.map((g) => g.anchorId).filter((id): id is string => id !== null);
      expect(new Set(held).size).toBe(held.length);
      if (now.some((g) => g.run.phase === 'approach' && g.anchorId === null)) sawWaiting = true;
    });
    expect(sawWaiting).toBe(true);
  });

  it('hands the rig the treadmill deck, a running gait held in place, and a seat on the bike', () => {
    const w = world();
    let onTreadmill = false;
    let onBike = false;
    run(w, [createGoer(w, { x: -16, z: 5.2 }, 14)], 14 * 2 + 60, ([g]) => {
      if (g === undefined || g.run.phase !== 'loop') return;
      const pose = goerPose(w, g);
      if (g.run.anchor === 'treadmill') {
        onTreadmill = true;
        expect(pose.y).toBeGreaterThan(0.1);
        expect(pose.speed).toBeGreaterThan(1);
        expect(pose.rest).toBeNull();
      }
      if (g.run.anchor === 'exercise-bike') {
        onBike = true;
        expect(pose.rest?.pose).toBe('sit');
        expect(pose.speed).toBe(0);
      }
    });
    expect(onTreadmill && onBike).toBe(true);
  });

  it('lets go of every station when it leaves', () => {
    const w = world();
    run(w, [createGoer(w, { x: -16, z: 5.2 }, 0)], 14 * 7 + 150);
    expect(w.taken.size).toBeLessThanOrEqual(1);
  });
});
