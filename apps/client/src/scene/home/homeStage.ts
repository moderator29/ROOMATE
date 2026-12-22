/**
 * What closes a room off from everything that is not it.
 *
 * The indoor lens stands back far enough to have him at a fifth of the
 * picture, which in a room on an outside wall is outside the building: past
 * the near walls, which are taken away for it, there was the end of the
 * floor, a pale nothing, and the houses opposite down to their doorsteps.
 *
 * So the room stands on a stage. Level with its floor and with its ceiling,
 * and along the lines of its walls beyond its corners, everything is one
 * quiet dark ground, and the street is only ever seen through a window.
 * Each face looks inwards and is drawn on that side alone, so whichever way
 * the view is turned the far ones are there and the near ones are not.
 *
 * Plan geometry only, and pure, so a test can send rays through it.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { WALL_CORNER } from '../camera/wallFade.ts';
import type { HomeShell, InteriorDef, InteriorRoomDef } from '@roomate/content';

/** A room's own walls on the plan, `[west, east, north, south]`, and how high its ceiling is. */
export interface StageRoom {
  readonly lines: readonly [number, number, number, number];
  readonly ceiling: number;
}

export type Side = 'west' | 'east' | 'north' | 'south';
export const SIDES: readonly Side[] = ['west', 'east', 'north', 'south'];

/** Metres it runs on past the room: further than any lens sees over, in air this dark. */
const FAR = 60;
/** Just under the boards and just over the ceiling, so neither ever flickers through it. */
const UNDER = -0.015;
const OVER = 0.11;
const TALL = 30;

type V = readonly [number, number, number];

/** Two triangles seen from the side their corners run anticlockwise on. */
const quad = (a: V, b: V, c: V, d: V): number[] => [...a, ...b, ...c, ...a, ...c, ...d];

const built = (positions: readonly number[]): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return geometry;
};

/**
 * The dark along the lines of the four walls, over the room's ceiling, and
 * past its corners, reaching in behind the bit of each corner that goes with
 * a wall taken away. What runs on past a wall belongs to that wall's side.
 */
function wings({ lines, ceiling }: StageRoom): {
  readonly over: number[];
  readonly past: Readonly<Record<Side, number[]>>;
} {
  const [w, e, n, s] = lines;
  const top = ceiling + OVER;
  /** From `a` to `b` along a wall's line, between two heights, facing the room. */
  const along = (side: Side, a: number, b: number, low: number, high: number): number[] => {
    if (side === 'north') return quad([a, low, n], [b, low, n], [b, high, n], [a, high, n]);
    if (side === 'south') return quad([b, low, s], [a, low, s], [a, high, s], [b, high, s]);
    if (side === 'west') return quad([w, low, b], [w, low, a], [w, high, a], [w, high, b]);
    return quad([e, low, a], [e, low, b], [e, high, b], [e, high, a]);
  };
  const over: number[] = [];
  const past: Record<Side, number[]> = { west: [], east: [], north: [], south: [] };
  for (const side of SIDES) {
    const alongX = side === 'north' || side === 'south';
    const [from, to] = alongX ? [w, e] : [n, s];
    past[alongX ? 'west' : 'north'].push(
      ...along(side, from - FAR, from + WALL_CORNER, -TALL, TALL),
    );
    past[alongX ? 'east' : 'south'].push(...along(side, to - WALL_CORNER, to + FAR, -TALL, TALL));
    over.push(...along(side, from, to, top, TALL), ...along(side, from, to, -TALL, UNDER));
  }
  return { over, past };
}

/** Level with the floor and with the ceiling, outside one of its walls. */
function apron({ lines, ceiling }: StageRoom, side: Side): number[] {
  const [w, e, n, s] = lines;
  /* The two long ones take the corners. */
  const [x0, x1, z0, z1] = {
    west: [w - FAR, w, n - FAR, s + FAR],
    east: [e, e + FAR, n - FAR, s + FAR],
    north: [w, e, n - FAR, n],
    south: [w, e, s, s + FAR],
  }[side] as [number, number, number, number];
  const top = ceiling + OVER;
  return [
    ...quad([x0, UNDER, z1], [x1, UNDER, z1], [x1, UNDER, z0], [x0, UNDER, z0]),
    ...quad([x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1]),
  ];
}

/**
 * The stage in two parts: what is always there, and what lies past a wall
 * with a window in it, by side. That would lie across the view of the
 * street, so it is drawn only while the lens is out past that wall itself.
 */
export function stageGeometry(
  room: StageRoom,
  seesOut: ReadonlySet<Side>,
): { readonly always: BufferGeometry; readonly beyond: ReadonlyMap<Side, BufferGeometry> } {
  const { over, past } = wings(room);
  const beyond = (side: Side): number[] => [...past[side], ...apron(room, side)];
  return {
    always: built([...over, ...SIDES.filter((side) => !seesOut.has(side)).flatMap(beyond)]),
    beyond: new Map([...seesOut].map((side) => [side, built(beyond(side))])),
  };
}

const FACING: Readonly<Record<number, Side>> = {
  0: 'north',
  90: 'west',
  180: 'south',
  270: 'east',
};

/**
 * The stage a room stands on: its own walls, or the lines a home says (`HomeShell.stage`),
 * where its rooms run into each other and are seen together.
 */
export function stageOf(
  home: InteriorDef,
  shell: HomeShell,
  room: InteriorRoomDef,
): { readonly room: StageRoom; readonly seesOut: ReadonlySet<Side> } {
  const whole = shell.stage.together.includes(room.id);
  const lines = whole
    ? ([0, home.width, 0, home.depth] as const)
    : ([room.x[0], room.x[1], room.z[0], room.z[1]] as const);
  const ceiling = whole
    ? Math.max(shell.ceiling, ...home.rooms.map((r) => r.ceiling ?? 0))
    : (room.ceiling ?? shell.ceiling);
  const seesOut = new Set(
    home.objects
      .filter((o) => o.kind === 'glazing' && (whole || o.room === room.id))
      .flatMap((o) => FACING[o.rotation] ?? []),
  );
  return { room: { lines, ceiling }, seesOut };
}

/** Whether the lens is out past this wall. */
export function lensBeyond(
  side: Side,
  { lines: [w, e, n, s] }: StageRoom,
  x: number,
  z: number,
): boolean {
  if (side === 'west') return x < w;
  if (side === 'east') return x > e;
  return side === 'north' ? z < n : z > s;
}
