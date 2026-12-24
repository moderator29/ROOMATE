/**
 * Everywhere one room of a home can be seen into from the next, on the plan.
 *
 * `roomWays` knows the doorways. An open-plan flat has more: two rooms with
 * no wall between them are one space, and a low wall hides nothing. And a
 * door that shuts itself hides the room behind it only while it is shut, so
 * each way says which door hangs in it, by the name `AutoDoors` hangs it by.
 */

import type { InteriorDef, InteriorRoomDef, WallDef } from '../apartment/types.js';
import { roomWays, type RoomWay } from './wallFaces.js';

export interface SightWay extends RoomWay {
  /** The door that hides what is behind it while it is shut, or null where nothing does. */
  readonly door: string | null;
}

/** A wall this near a boundary stands on it, and a gap narrower than this is a joint. Metres. */
const ON_LINE = 0.15;
const GAP = 0.05;

type Span = readonly [number, number];

const less = (spans: readonly Span[], [from, to]: Span): readonly Span[] =>
  spans.flatMap(([a, b]): Span[] =>
    to <= a || from >= b
      ? [[a, b]]
      : [
          [a, Math.max(a, from)],
          [Math.min(b, to), b],
        ],
  );

/** What is left open of the line two rooms share: `axis` is the one they lie side by side along. */
function openSides(
  walls: readonly WallDef[],
  a: InteriorRoomDef,
  b: InteriorRoomDef,
  axis: 'x' | 'z',
): readonly SightWay[] {
  const line = a[axis][1];
  if (Math.abs(line - b[axis][0]) > ON_LINE) return [];
  const other = axis === 'x' ? 'z' : 'x';
  const shared: Span = [Math.max(a[other][0], b[other][0]), Math.min(a[other][1], b[other][1])];
  if (shared[1] - shared[0] < GAP) return [];
  const [on, along] = axis === 'x' ? ([0, 1] as const) : ([1, 0] as const);
  const open = walls
    .filter(
      ({ kind, from, to }) =>
        kind !== 'low' && Math.abs(from[on] - line) < ON_LINE && Math.abs(to[on] - line) < ON_LINE,
    )
    .reduce<readonly Span[]>(
      (left, { from, to }) =>
        less(left, [Math.min(from[along], to[along]), Math.max(from[along], to[along])]),
      [shared],
    );
  const spot = (at: number): readonly [number, number] => (axis === 'x' ? [line, at] : [at, line]);
  return open
    .filter(([from, to]) => to - from > GAP)
    .map(([from, to]) => ({ rooms: [a.id, b.id], from: spot(from), to: spot(to), door: null }));
}

/** The door that can hide a doorway: one in a wall between two rooms. A way out of doors may be glass. */
function doorIn(home: InteriorDef, way: RoomWay): string | null {
  const [x, z] = [(way.from[0] + way.to[0]) / 2, (way.from[1] + way.to[1]) / 2];
  for (const wall of home.walls) {
    if (wall.kind !== 'partition') continue;
    const long = Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]);
    for (const { at, doorless } of wall.openings ?? []) {
      const hx = wall.from[0] + ((wall.to[0] - wall.from[0]) * at) / long;
      const hz = wall.from[1] + ((wall.to[1] - wall.from[1]) * at) / long;
      if (Math.hypot(hx - x, hz - z) > 0.01) continue;
      return doorless === true ? null : `${wall.id}@${at.toFixed(2)}`;
    }
  }
  return null;
}

export function sightWays(home: InteriorDef): readonly SightWay[] {
  return [
    ...roomWays(home).map((way) => ({ ...way, door: doorIn(home, way) })),
    ...home.rooms.flatMap((a) =>
      home.rooms.flatMap((b) =>
        a === b ? [] : [...openSides(home.walls, a, b, 'x'), ...openSides(home.walls, a, b, 'z')],
      ),
    ),
  ];
}
