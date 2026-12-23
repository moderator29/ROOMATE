/**
 * The room stays (23 December): the camera flies inside it, close behind him,
 * and nothing is taken away for it. So a public room is whole from every side,
 * with room behind whoever comes in, lanes to fly along and nothing hanging
 * in them; and nobody sits on nothing and nothing floats.
 */

import { describe, expect, it } from 'vitest';
import {
  FURNITURE_MODELS,
  HANGS_CLEAR_M,
  INTERIORS,
  PORTALS,
  ROOM_LIFE,
  interiorAt,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { BUILDERS } from '../../scene/props/registry.ts';
import { fixedAtWall, hangsOnWall, standingOn } from '../../scene/props/wallMounts.ts';
import { landingFor } from '../place/arrive.ts';
import { dressGeometry } from './dress.ts';

const ROOMS: readonly InteriorDef[] = Object.keys(ROOM_LIFE).flatMap((id) => {
  const room = Object.values(INTERIORS).find((one) => one.id === id);
  return room === undefined ? [] : [room];
});
/** Under the sky: a kerb along the boulevard and not a wall. */
const OPEN_AIR = ['glasswharf-plaza'];

const LANE_M = 1.3;
const BEHIND_HIM_M = 2.4;
const DOOR_M = 1;
const TALL_M = 1.3;
/** The least there is under a lamp anywhere he walks. */
const OVERHEAD_M = 2.3;

const boxOf = (one: InteriorObjectDef): readonly [number, number] =>
  Math.round(one.rotation / 90) % 2 !== 0 ? [one.depth, one.width] : [one.width, one.depth];

/** How far a point is from the nearest thing that stands on the floor and stops him. */
function toSolid(room: InteriorDef, x: number, z: number, over = 0): number {
  return Math.min(
    ...room.objects
      .filter((one) => one.solid && (one.elevation ?? 0) < 1 && one.height > over)
      .map((one) => {
        const [w, d] = boxOf(one);
        return Math.hypot(
          Math.max(0, Math.abs(x - one.x) - w / 2),
          Math.max(0, Math.abs(z - one.z) - d / 2),
        );
      }),
  );
}

/** Fixed to a wall of the room, its own or one between two rooms. */
const againstAWall = (room: InteriorDef, { x, z }: InteriorObjectDef): boolean =>
  room.walls.some(({ from, to }) => {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const share = Math.min(
      1,
      Math.max(0, ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz)),
    );
    return Math.hypot(x - from[0] - dx * share, z - from[1] - dz * share) < 0.35;
  });

const toWall = ({ width, depth }: InteriorDef, x: number, z: number): number =>
  Math.min(x, z, width - x, depth - z);

/** Every spot a lane's width reaches from where he comes in. */
function reach(room: InteriorDef, from: { readonly x: number; readonly z: number }) {
  const cell = 0.1;
  const half = LANE_M / 2;
  const clear = (x: number, z: number): boolean =>
    toWall(room, x, z) >= half && toSolid(room, x, z) >= half;
  const key = (i: number, k: number): string => `${String(i)},${String(k)}`;
  const start = [Math.round(from.x / cell), Math.round(from.z / cell)] as const;
  const seen = new Set([key(...start)]);
  const cells: (readonly [number, number])[] = [start];
  for (const [i, k] of cells)
    for (const [di, dk] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next = [i + di, k + dk] as const;
      if (seen.has(key(...next)) || !clear(next[0] * cell, next[1] * cell)) continue;
      seen.add(key(...next));
      cells.push(next);
    }
  return (x: number, z: number): boolean =>
    cells.some(([i, k]) => Math.hypot(i * cell - x, k * cell - z) < 0.9);
}

const waysIn = (room: InteriorDef) =>
  PORTALS.filter(({ to }) => to !== null && interiorAt(to)?.id === room.id).map((portal) => ({
    id: portal.id,
    landing: landingFor(portal),
  }));

describe('a public room that stays', () => {
  it('has four walls to the ceiling, open only at its doors', () => {
    for (const room of ROOMS.filter(({ id }) => !OPEN_AIR.includes(id))) {
      const { width: w, depth: d } = room;
      for (const [side, from, to] of [
        ['north', [0, 0], [w, 0]],
        ['south', [0, d], [w, d]],
        ['west', [0, 0], [0, d]],
        ['east', [w, 0], [w, d]],
      ] as const) {
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const along = room.walls
          .filter(
            (wall) =>
              wall.kind !== 'low' &&
              [wall.from, wall.to].every(([x, z]) =>
                from[0] === to[0] ? Math.abs(x - from[0]) < 0.01 : Math.abs(z - from[1]) < 0.01,
              ),
          )
          .reduce(
            (sum, wall) => sum + Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]),
            0,
          );
        expect(along, `${room.id}: ${side}`).toBeCloseTo(length, 1);
      }
      for (const { openings = [] } of room.walls)
        for (const { width } of openings) expect(width, room.id).toBeGreaterThanOrEqual(DOOR_M);
    }
  });

  it('shuts its street door: the leaves fill the opening', () => {
    for (const room of ROOMS)
      for (const { from, openings = [] } of room.walls)
        for (const { at, width } of openings) {
          const door = room.objects.find(
            ({ kind, x, z }) => kind === 'door' && Math.hypot(x - from[0] - at, z - from[1]) < 0.4,
          );
          if (door === undefined) continue;
          expect(door.depth, door.id).toBeGreaterThan(width - 0.12);
          expect(door.depth, door.id).toBeLessThanOrEqual(width);
        }
  });

  it('has something on the wall he came in by, which he sees when he turns round', () => {
    for (const room of ROOMS.filter(({ id }) => !OPEN_AIR.includes(id))) {
      const hung = [
        ...room.objects.filter((one) => one.z > room.depth - 0.4 && (one.elevation ?? 0) > 0.3),
        ...(ROOM_LIFE[room.id]?.boards ?? []).filter(({ z }) => z > room.depth - 0.4),
      ];
      expect(hung.length, room.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('gives the camera room behind him wherever he is put down', () => {
    const tight = ROOMS.flatMap((room) =>
      waysIn(room)
        .filter(({ landing: { x, z, facing } }) => {
          for (let back = 0.2; back <= BEHIND_HIM_M; back += 0.1) {
            const [bx, bz] = [x - Math.sin(facing) * back, z - Math.cos(facing) * back];
            if (toWall(room, bx, bz) < 0.1) return true;
            if (toSolid(room, bx, bz, 1.6) < 0.25) return true;
          }
          return false;
        })
        .map(({ id }) => `${room.id} by ${id}`),
    );
    expect(tight).toEqual(TIGHT);
  });

  it('has a lane the camera can follow him along to everything he can use', () => {
    const cut = ROOMS.flatMap((room) => {
      const [way] = waysIn(room);
      const from = way?.landing ?? room.spawnPoints[0];
      if (from === undefined) return [];
      const reached = reach(room, from);
      return room.objects
        .filter(({ interactAt }) => interactAt !== undefined)
        .filter(({ interactAt: at }) => at !== undefined && !reached(at.x, at.z))
        .map(({ id }) => `${room.id}: ${id}`);
    });
    expect(cut).toEqual(NARROW);
  });

  it('counts everything tall as solid', () => {
    const ghosts = ROOMS.flatMap((room) =>
      room.objects
        .filter((one) => (one.elevation ?? 0) < 0.3 && one.height > TALL_M && !one.solid)
        .filter(({ kind }) => !SOFT.includes(kind))
        .map(({ id }) => `${room.id}: ${id}`),
    );
    expect(ghosts).toEqual([]);
  });

  it('hangs nothing where the camera flies: only along the walls lower than two metres sixty', () => {
    for (const room of ROOMS) {
      const life = ROOM_LIFE[room.id];
      if (life === undefined) continue;
      const { solid, glow } = dressGeometry(life.dress, room);
      for (const part of [solid, glow]) {
        const at = part?.getAttribute('position');
        for (let i = 0; i < (at?.count ?? 0); i += 1) {
          const [x, y, z] = [at?.getX(i) ?? 0, at?.getY(i) ?? 0, at?.getZ(i) ?? 0];
          if (y < 0.1 || toWall(room, x, z) < 0.9) continue;
          expect(y, `${room.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(
            HANGS_CLEAR_M - 0.01,
          );
        }
      }
      solid?.dispose();
      glow?.dispose();
    }
  });

  it('hangs its own lamps out of reach of his ears', () => {
    const low = ROOMS.flatMap((room) =>
      room.objects
        .filter(({ kind }) => FROM_CEILING.includes(kind))
        .filter(({ x, z }) => toWall(room, x, z) >= 0.9)
        .filter((one) => (one.elevation ?? 0) < OVERHEAD_M && !againstAWall(room, one))
        .map(({ id }) => `${room.id}: ${id}`),
    );
    expect(low).toEqual([]);
  });

  it('draws every seat, and hangs nothing in the air', () => {
    const drawn = (one: InteriorObjectDef): boolean =>
      one.kind in FURNITURE_MODELS ||
      ((BUILDERS as Readonly<Record<string, ((o: InteriorObjectDef) => unknown[]) | undefined>>)[
        one.kind
      ]?.(one).length ?? 0) > 0;
    const nothing = ROOMS.flatMap((room) =>
      room.objects
        .filter(({ restAt }) => restAt !== undefined)
        .filter((one) => !drawn(one))
        .map(({ id }) => `${room.id}: ${id}`),
    );
    expect(nothing).toEqual([]);
    const floating = ROOMS.flatMap((room) =>
      room.objects
        .filter(({ elevation = 0 }) => elevation > 0.05)
        .filter((one) => !hangsOnWall(one) && !fixedAtWall(one) && !FROM_CEILING.includes(one.kind))
        .filter((one) => standingOn(one, room.objects) === undefined)
        .filter((one) => !againstAWall(room, one))
        .map(({ id }) => `${room.id}: ${id}`),
    );
    expect(floating).toEqual([]);
  });
});

/** Leaves, cloth and light: he brushes past them. */
const SOFT = [
  'ward-curtain',
  'folding-screen',
  'drip-stand',
  'wayfinding-sign',
  'plant',
  'potted-tree',
  'lamp',
  'floor-lamp',
  'curtains',
  'door',
  'sliding-door',
  'staff',
];
const FROM_CEILING = [
  'pendant-lamp',
  'chandelier',
  'ceiling-light',
  'ceiling-fan',
  'hanging-sign',
  'air-con',
];
/** Still to be mended, each by name. These lists only shrink. */
const TIGHT: readonly string[] = [
  /* Out of the lift there are 1.4 metres to its doors. */
  'overnight-lobby by overnight-lift-9-g-0',
  'overnight-lobby by overnight-lift-9-g-1',
  'overnight-lobby by overnight-lift-r-g-0',
  'overnight-lobby by overnight-lift-r-g-1',
  /* Out of the revolving door, with the shop fronts behind him. */
  'glasswharf-plaza by forkyard-down',
  /* Off the escalator: 1.6 metres to the glass, with the stairs behind him. */
  'forkyard by glasswharf-up',
];
const NARROW: readonly string[] = [];
