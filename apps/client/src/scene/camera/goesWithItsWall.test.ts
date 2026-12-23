/**
 * What stands at a wall goes with the wall. From the corridor the bathroom's
 * wall is looked through, and its basin stood alone on a pale floor.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef } from '@roomate/content';
import { seeThroughWalls, shownOf, stepForegroundFade, watchForeground } from './foregroundFade.ts';
import { standingOf } from './standing.ts';
import { wallFadeAt } from './wallFade.ts';

type Vec3 = readonly [number, number, number];

/** The resting lens over him, held upright and held sideways: south-east, metres. */
const LENSES: readonly Vec3[] = [
  [3.5, 2.6, 3.5],
  [5.2, 3.1, 5.2],
];
const ON_FLOOR = new Set(['basin', 'toilet', 'shower', 'socket']);
const ON_WALL = new Set(['mirror', 'picture', 'shelf', 'pinboard', 'air-con', 'ac-split']);
const CEILING = new Set(['ceiling-light', 'ceiling-fan', 'pendant-lamp']);

/** The nearest full-height wall and the spot on it, for what is at one. */
function wallSpot(object: InteriorObjectDef): Vec3 | null {
  let best: Vec3 | null = null;
  let near = 0.7;
  for (const { from, to, kind } of FLAT_3B.walls) {
    if (kind === 'low') continue;
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const along = ((object.x - from[0]) * dx + (object.z - from[1]) * dz) / (dx * dx + dz * dz);
    const t = Math.min(1, Math.max(0, along));
    const spot: Vec3 = [from[0] + t * dx, 1, from[1] + t * dz];
    const gap = Math.hypot(object.x - spot[0], object.z - spot[2]);
    if (gap >= near) continue;
    near = gap;
    best = spot;
  }
  return best;
}

const fixed = FLAT_3B.objects.filter(
  (o) =>
    ON_FLOOR.has(o.kind) ||
    ON_WALL.has(o.kind) ||
    ((o.elevation ?? 0) >= 1.2 && !CEILING.has(o.kind) && o.kind !== 'glazing'),
);

/** Settle the clearing with him at a spot, then name what is drawn. */
function drawnAt(focus: Vec3, lens: Vec3): Set<string> {
  const eye: Vec3 = [focus[0] + lens[0], lens[1], focus[2] + lens[2]];
  for (let i = 0; i < 60; i += 1) stepForegroundFade(eye, focus, 1, 0.1);
  return new Set(fixed.filter((o) => (shownOf(o.id) ?? 0) > 0.02).map((o) => o.id));
}

describe('what is fixed to a wall', () => {
  const stops = fixed.map((o) => watchForeground(standingOf(o), () => undefined));
  stops.push(seeThroughWalls(FLAT_3B.walls.filter((wall) => wall.kind !== 'low')));
  it.each(FLAT_3B.rooms.map((room) => [room.id, room] as const))(
    'goes with it, seen from the %s',
    (_, room) => {
      const left = new Set<string>();
      for (const lens of LENSES)
        for (const u of [0.15, 0.5, 0.85])
          for (const v of [0.15, 0.5, 0.85]) {
            const focus: Vec3 = [
              room.x[0] + u * (room.x[1] - room.x[0]),
              0,
              room.z[0] + v * (room.z[1] - room.z[0]),
            ];
            const eye: Vec3 = [focus[0] + lens[0], lens[1], focus[2] + lens[2]];
            const drawn = drawnAt(focus, lens);
            for (const o of fixed) {
              const wall = wallSpot(o);
              if (wall !== null && drawn.has(o.id) && wallFadeAt(wall, eye, focus) > 0.9)
                left.add(o.id);
            }
          }
      expect([...left]).toEqual([]);
    },
  );

  it('keeps the bathroom whole from inside it', () => {
    const drawn = drawnAt([10.5, 0, 7.8], LENSES[0] ?? [0, 0, 0]);
    const own = fixed.filter((o) => o.room === 'bathroom' && ON_FLOOR.has(o.kind));
    expect(own.length).toBeGreaterThanOrEqual(3);
    for (const { id } of own) expect(drawn.has(id), id).toBe(true);
  });

  it('is let go of afterwards', () => {
    for (const stop of stops) stop();
    expect(shownOf('basin')).toBeNull();
  });
});
