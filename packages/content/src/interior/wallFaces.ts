/**
 * A home's walls, taken apart into the faces each room sees.
 *
 * A wall in the plan is one line, but the two rooms either side of it are
 * finished differently, and a long wall runs past several rooms. So every
 * wall is cut along its length where a room begins or ends, and each side of
 * each stretch is given to the room it faces, or to nobody where it faces
 * the street. A face is an ordinary `WallDef` of half the thickness, so
 * doorways and windows are cut through it by the code that already does.
 */

import type { InteriorDef, InteriorRoomDef, WallDef, WallTreatmentId } from '../apartment/types.js';

export interface WallFace {
  /** The room that sees it, or null for the outside. */
  readonly room: string | null;
  readonly treatment: WallTreatmentId;
  readonly wall: WallDef;
  /** Which side of the plan's line it is on: 1 towards +z or +x, -1 the other way. */
  readonly side: 1 | -1;
}

/** How far off a wall's face a room is looked for, in metres. */
const PROBE = 0.12;

function roomAt(rooms: readonly InteriorRoomDef[], x: number, z: number): InteriorRoomDef | null {
  return rooms.find((r) => x > r.x[0] && x < r.x[1] && z > r.z[0] && z < r.z[1]) ?? null;
}

function stretch(
  wall: WallDef,
  span: readonly [number, number],
  side: 1 | -1,
  ends: readonly [boolean, boolean],
): WallDef {
  const alongX = wall.from[1] === wall.to[1];
  const length = Math.abs(alongX ? wall.to[0] - wall.from[0] : wall.to[1] - wall.from[1]);
  const way = Math.sign(alongX ? wall.to[0] - wall.from[0] : wall.to[1] - wall.from[1]);
  const off = (side * wall.thickness) / 4;
  const point = (d: number): readonly [number, number] =>
    alongX
      ? [wall.from[0] + way * d, wall.from[1] + off]
      : [wall.from[0] + off, wall.from[1] + way * d];
  /* A wall that ends at a corner runs on to the corner's far face, so no slit is left. */
  const from = span[0] - (ends[0] ? wall.thickness / 2 : 0);
  const to = Math.min(span[1], length) + (ends[1] ? wall.thickness / 2 : 0);
  const openings = (wall.openings ?? [])
    .map((o) => ({ ...o, at: o.at - from }))
    .filter((o) => o.at + o.width / 2 > 0.01 && o.at - o.width / 2 < to - from - 0.01);
  return {
    ...wall,
    id: `${wall.id}${side > 0 ? '+' : '-'}${span[0].toFixed(2)}`,
    from: point(from),
    to: point(to),
    thickness: wall.thickness / 2,
    openings,
  };
}

/** Every face of every full-height wall of a home. Walls run along x or along z. */
export function wallFaces(home: InteriorDef): readonly WallFace[] {
  const faces: WallFace[] = [];
  for (const wall of home.walls) {
    if (wall.kind === 'low') continue;
    const alongX = wall.from[1] === wall.to[1];
    const start = alongX ? wall.from[0] : wall.from[1];
    const end = alongX ? wall.to[0] : wall.to[1];
    const line = alongX ? wall.from[1] : wall.from[0];
    const length = Math.abs(end - start);
    const way = Math.sign(end - start);
    for (const side of [1, -1] as const) {
      const off = line + side * (wall.thickness / 2 + PROBE);
      const at = (d: number): InteriorRoomDef | null => {
        const p = start + way * d;
        return alongX ? roomAt(home.rooms, p, off) : roomAt(home.rooms, off, p);
      };
      const cuts = home.rooms
        .flatMap((r) => (alongX ? r.x : r.z))
        .map((p) => (p - start) * way)
        .filter((d) => d > 0.01 && d < length - 0.01);
      const marks = [0, ...[...new Set(cuts)].sort((a, b) => a - b), length];
      let from = 0;
      for (let i = 1; i < marks.length; i += 1) {
        const mark = marks[i] ?? length;
        const here = at((from + mark) / 2);
        const next = marks[i + 1];
        /* The same room goes on: do not cut its wall where another room ends. */
        if (next !== undefined && at((mark + next) / 2) === here) continue;
        faces.push({
          side,
          room: here?.id ?? null,
          treatment: wall.treatment ?? here?.walls ?? 'plaster',
          wall: stretch(wall, [from, mark], side, [
            here === null && from === 0,
            here === null && mark === length,
          ]),
        });
        from = mark;
      }
    }
  }
  return faces;
}

/** A way from one room to the next, on the floor: a doorway, in metres. */
export interface RoomWay {
  readonly rooms: readonly [string, string];
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
}

/** Every doorway that joins two rooms of a home. */
export function roomWays(home: InteriorDef): readonly RoomWay[] {
  const ways: RoomWay[] = [];
  for (const wall of home.walls) {
    const alongX = wall.from[1] === wall.to[1];
    const way = Math.sign(alongX ? wall.to[0] - wall.from[0] : wall.to[1] - wall.from[1]);
    const on = (d: number): readonly [number, number] =>
      alongX ? [wall.from[0] + way * d, wall.from[1]] : [wall.from[0], wall.from[1] + way * d];
    const reach = wall.thickness / 2 + PROBE;
    for (const { at, width } of wall.openings ?? []) {
      const [x, z] = on(at);
      const a = alongX ? roomAt(home.rooms, x, z - reach) : roomAt(home.rooms, x - reach, z);
      const b = alongX ? roomAt(home.rooms, x, z + reach) : roomAt(home.rooms, x + reach, z);
      if (a === null || b === null || a === b) continue;
      ways.push({ rooms: [a.id, b.id], from: on(at - width / 2), to: on(at + width / 2) });
    }
  }
  return ways;
}
