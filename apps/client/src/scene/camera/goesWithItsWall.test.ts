/**
 * What stands at a wall goes with the wall. From the corridor the bathroom's
 * wall is looked through, and its basin stood alone on a pale floor.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  FLAT_3C,
  HOME_INTERIORS,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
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
function wallSpot(home: InteriorDef, object: InteriorObjectDef): Vec3 | null {
  let best: Vec3 | null = null;
  let near = 0.7;
  for (const { from, to, kind } of home.walls) {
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

const fixedIn = (home: InteriorDef): readonly InteriorObjectDef[] =>
  home.objects.filter(
    (o) =>
      ON_FLOOR.has(o.kind) ||
      ON_WALL.has(o.kind) ||
      ((o.elevation ?? 0) >= 1.2 && !CEILING.has(o.kind) && o.kind !== 'glazing'),
  );

/** Settle the clearing with him at a spot, then name what is drawn. */
function drawnAt(
  fixed: readonly InteriorObjectDef[],
  focus: Vec3,
  [x, y, z]: Vec3 = [3.5, 2.6, 3.5],
): Set<string> {
  const eye: Vec3 = [focus[0] + x, y, focus[2] + z];
  for (let i = 0; i < 60; i += 1) stepForegroundFade(eye, focus, 1, 0.1);
  return new Set(fixed.filter((o) => (shownOf(o.id) ?? 0) > 0.02).map((o) => o.id));
}

/** Puts a home's fixed things and its walls before the lens for one block of tests. */
function standUp(home: InteriorDef, fixed: readonly InteriorObjectDef[]): void {
  let stops: (() => void)[] = [];
  beforeAll(() => {
    stops = fixed.map((o) => watchForeground(standingOf(o), () => undefined));
    stops.push(seeThroughWalls(home.walls.filter((wall) => wall.kind !== 'low')));
  });
  afterAll(() => {
    for (const stop of stops) stop();
  });
}

/** Every home drawn whole, friends' homes too. One on the home kit draws a room at a time. */
const EVERY: readonly InteriorDef[] = [FLAT_3B, FLAT_3C, ...Object.values(HOME_INTERIORS)];
const HOMES = EVERY.filter((home, at, all) => home.shell === undefined && all.indexOf(home) === at);

it('looks at friends\u2019 homes as well as the flat', () => {
  expect(HOMES.length).toBeGreaterThan(4);
});

describe.each(HOMES.map((home) => [home.name, home] as const))(
  'what is fixed to a wall in %s',
  (_, home) => {
    const fixed = fixedIn(home);
    standUp(home, fixed);
    it.each(home.rooms.map((room) => [room.id, room] as const))(
      'goes with it, seen from the %s',
      (_id, room) => {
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
              const drawn = drawnAt(fixed, focus, lens);
              for (const o of fixed) {
                const wall = wallSpot(home, o);
                if (wall !== null && drawn.has(o.id) && wallFadeAt(wall, eye, focus) > 0.9)
                  left.add(o.id);
              }
            }
        expect([...left]).toEqual([]);
      },
    );
  },
);

describe('the bathroom of the flat', () => {
  const fixed = fixedIn(FLAT_3B);
  standUp(FLAT_3B, fixed);
  it('is whole from inside it', () => {
    const drawn = drawnAt(fixed, [10.5, 0, 7.8]);
    const own = fixed.filter((o) => o.room === 'bathroom' && ON_FLOOR.has(o.kind));
    expect(own.length).toBeGreaterThanOrEqual(3);
    for (const { id } of own) expect(drawn.has(id), id).toBe(true);
  });
});
