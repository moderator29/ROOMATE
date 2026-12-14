/**
 * The mall's floors as rectangles, and the edges where a floor meets the
 * atrium void: where the glass balustrades, the clad slab edges and their
 * light lines go. Pure: no three.js, tested on its own.
 *
 * Edges are found on a quarter-metre grid rather than by hand, so a bridge
 * or a hole added to the layout grows its own balustrade, and the openings
 * an escalator or a lift lands through are cut out of it in one place.
 */

import {
  ENTRANCE_HALL,
  ESCALATOR,
  ESCALATOR_RUN,
  MALL_BRIDGES,
  MALL_ESCALATORS,
  MALL_FOOTPRINT,
  MALL_LIFT,
  MALL_LIFTS,
  MALL_VOID,
  type MallLevelId,
  type PlanRect,
} from '@roomate/content';

/** Remove `hole` from each rectangle, splitting it into at most four. */
export function subtractRect(rects: readonly PlanRect[], hole: PlanRect): PlanRect[] {
  const out: PlanRect[] = [];
  for (const r of rects) {
    const overlaps = r.x0 < hole.x1 && r.x1 > hole.x0 && r.z0 < hole.z1 && r.z1 > hole.z0;
    if (!overlaps) {
      out.push(r);
      continue;
    }
    if (r.z0 < hole.z0) out.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: hole.z0 });
    if (r.z1 > hole.z1) out.push({ x0: r.x0, x1: r.x1, z0: hole.z1, z1: r.z1 });
    const z0 = Math.max(r.z0, hole.z0);
    const z1 = Math.min(r.z1, hole.z1);
    if (r.x0 < hole.x0) out.push({ x0: r.x0, x1: hole.x0, z0, z1 });
    if (r.x1 > hole.x1) out.push({ x0: hole.x1, x1: r.x1, z0, z1 });
  }
  return out;
}

/** Each lift's glass shaft on plan. */
export function liftShafts(): PlanRect[] {
  return MALL_LIFTS.map((lift) => ({
    x0: lift.x - MALL_LIFT.shaftDepth / 2,
    x1: lift.x + MALL_LIFT.shaftDepth / 2,
    z0: lift.z - MALL_LIFT.shaftWidth / 2,
    z1: lift.z + MALL_LIFT.shaftWidth / 2,
  }));
}

/** Level 1's west end is part of the void: the entrance hall is double height. */
const HALL_VOID: PlanRect = {
  x0: ENTRANCE_HALL.x0,
  x1: MALL_VOID.x0,
  z0: ENTRANCE_HALL.z0,
  z1: ENTRANCE_HALL.z1,
};

/**
 * Rooms behind closed walls beside the entrance hall on the ground floor and
 * Level 1: the security office and the plant. Not floor a shopper walks on,
 * and not a drop either, so no balustrade runs along them.
 */
export const BACK_OF_HOUSE: readonly PlanRect[] = [
  { x0: ENTRANCE_HALL.x0, x1: ENTRANCE_HALL.x1, z0: MALL_FOOTPRINT.z0, z1: ENTRANCE_HALL.z0 },
  { x0: ENTRANCE_HALL.x0, x1: ENTRANCE_HALL.x1, z0: ENTRANCE_HALL.z1, z1: MALL_FOOTPRINT.z1 },
];

/** Whether a level has the back-of-house rooms (Level 2 is the cinema lobby over them). */
export function hasBackOfHouse(level: MallLevelId): boolean {
  return level === 'g' || level === 'l1';
}

/** The open void on a level, as rectangles. */
export function voidsOn(level: MallLevelId): PlanRect[] {
  if (level === 'l1') return [MALL_VOID, HALL_VOID];
  if (level === 'l2') return [MALL_VOID];
  return [];
}

/** The slab on a level, as rectangles: the footprint less its void, plus its bridges, less the shafts. */
export function floorRects(level: MallLevelId): PlanRect[] {
  let rects: PlanRect[] = [MALL_FOOTPRINT];
  for (const hole of voidsOn(level)) rects = subtractRect(rects, hole);
  for (const bridge of MALL_BRIDGES) if (bridge.level === level) rects.push(bridge);
  for (const shaft of liftShafts()) rects = subtractRect(rects, shaft);
  if (hasBackOfHouse(level)) for (const room of BACK_OF_HOUSE) rects = subtractRect(rects, room);
  return rects;
}

/** A straight run of slab edge. `nx, nz` point from the floor out over the void. */
export interface VoidEdge {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  readonly nx: number;
  readonly nz: number;
}

const CELL = 0.25;

function inside(rects: readonly PlanRect[], x: number, z: number): boolean {
  return rects.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
}

/**
 * Where people step on and off: the comb plates of the escalators that land
 * on this level, and the lift doors. The balustrade stops for these.
 */
export function openingsOn(level: MallLevelId): PlanRect[] {
  const out: PlanRect[] = [];
  const half = ESCALATOR.overallWidth / 2;
  for (const escalator of MALL_ESCALATORS) {
    const ends: number[] = [];
    if (escalator.from === level) ends.push(escalator.x);
    if (escalator.to === level) ends.push(escalator.x + escalator.heading * ESCALATOR_RUN);
    for (const x of ends)
      out.push({ x0: x - 0.4, x1: x + 0.4, z0: escalator.z - half, z1: escalator.z + half });
  }
  return out;
}

/**
 * Every run of slab edge on a level that faces the void. With `open` the
 * runs stop at the openings (the balustrade); without, they run through
 * (the clad edge and its light line).
 */
export function voidEdges(level: MallLevelId, open: boolean): VoidEdge[] {
  const floors = floorRects(level);
  const solid = [...liftShafts(), ...(hasBackOfHouse(level) ? BACK_OF_HOUSE : [])];
  const openings = open ? openingsOn(level) : [];
  const f = MALL_FOOTPRINT;
  const isFloor = (x: number, z: number): boolean => inside(floors, x, z);
  /* Off the footprint is the outside wall, and a shaft has its own glass: neither wants a rail. */
  const isVoid = (x: number, z: number): boolean =>
    x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && !isFloor(x, z) && !inside(solid, x, z);
  const pieces: VoidEdge[] = [];
  const nx = Math.round((f.x1 - f.x0) / CELL);
  const nz = Math.round((f.z1 - f.z0) / CELL);
  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < nz; j += 1) {
      const cx = f.x0 + (i + 0.5) * CELL;
      const cz = f.z0 + (j + 0.5) * CELL;
      if (!isFloor(cx, cz)) continue;
      const sides: readonly (readonly [number, number])[] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dz] of sides) {
        if (!isVoid(cx + dx * CELL, cz + dz * CELL)) continue;
        const ex = cx + (dx * CELL) / 2;
        const ez = cz + (dz * CELL) / 2;
        if (inside(openings, ex, ez)) continue;
        const along = dx === 0;
        pieces.push({
          x0: along ? ex - CELL / 2 : ex,
          x1: along ? ex + CELL / 2 : ex,
          z0: along ? ez : ez - CELL / 2,
          z1: along ? ez : ez + CELL / 2,
          nx: dx,
          nz: dz,
        });
      }
    }
  }
  return mergeEdges(pieces);
}

/** Join pieces that sit end to end on one line and face the same way. */
function mergeEdges(pieces: readonly VoidEdge[]): VoidEdge[] {
  const key = (e: VoidEdge): string => (e.nz !== 0 ? `z${e.z0}:${e.nz}` : `x${e.x0}:${e.nx}`);
  const groups = new Map<string, VoidEdge[]>();
  for (const piece of pieces) {
    const k = key(piece);
    const list = groups.get(k);
    if (list === undefined) groups.set(k, [piece]);
    else list.push(piece);
  }
  const out: VoidEdge[] = [];
  for (const list of groups.values()) {
    const horizontal = list[0]?.nz !== 0;
    const start = (e: VoidEdge): number => (horizontal ? e.x0 : e.z0);
    const end = (e: VoidEdge): number => (horizontal ? e.x1 : e.z1);
    const sorted = [...list].sort((a, b) => start(a) - start(b));
    const runs: VoidEdge[] = [];
    for (const piece of sorted) {
      const last = runs[runs.length - 1];
      if (last !== undefined && Math.abs(start(piece) - end(last)) < 1e-6) {
        runs[runs.length - 1] = horizontal ? { ...last, x1: piece.x1 } : { ...last, z1: piece.z1 };
      } else {
        runs.push(piece);
      }
    }
    out.push(...runs);
  }
  return out;
}
