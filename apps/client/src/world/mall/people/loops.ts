/**
 * The loops people walk in the mall, as route points (`route.ts`).
 *
 * - **Gallery loops**: along one lane of a level, across at a crossing (a
 *   bridge, or open floor), back along a lane on the other side, with a few
 *   stops at the glass of a shop on the way. Or, for those who stay on one
 *   side, out along one lane and back along its neighbour.
 * - **Escalator loops**: up one escalator of a pair, a turn of the gallery
 *   on the floor above, and down the other.
 * - **The food hall**: between the tables of the seating sea.
 * - **Staff rounds**: a guard's slow beat of a whole level, and a cleaner's
 *   circuit of the food court or the ground-floor spine.
 *
 * All of it is laid on `MALL_WALKWAYS`, so nobody walks through a bench, a
 * planter, a column or the void. Deterministic: the same seed gives the same
 * loop.
 */

import {
  ESCALATOR,
  ESCALATOR_RUN,
  MALL_CLEAN_SPOTS,
  MALL_COLUMN_XS,
  MALL_CROWD,
  MALL_ESCALATORS,
  MALL_FOOD_COURT,
  MALL_INFO_DESK,
  MALL_WALKWAYS,
  foodHallTrayStop,
  mallLevelY,
  type EscalatorDef,
} from '@roomate/content';
import type { RoutePoint } from './route.ts';

/** A seeded stream of numbers in [0, 1): drawing only, never the sim's dice. */
export type Rand = () => number;

export function seeded(seed: string): Rand {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(rand: Rand, min: number, max: number): number {
  return min + (max - min) * rand();
}

export function pickOf<T>(rand: Rand, list: readonly T[]): T | undefined {
  return list[Math.floor(rand() * list.length)];
}

export type WalkLevel = keyof typeof MALL_WALKWAYS;

const SOUTH_FACE = Math.PI;
const NORTH_FACE = 0;

/**
 * An x where a walk across the column line misses the columns: from an
 * inner lane to the glass, or from one lane to its neighbour.
 */
function clearOfColumns(x: number): number {
  const column = MALL_COLUMN_XS.reduce((best, c) =>
    Math.abs(c - x) < Math.abs(best - x) ? c : best,
  );
  return Math.abs(x - column) < 0.9 ? column + (x >= column ? 0.9 : -0.9) : x;
}

/** A stop at the glass of the shops on the side of `z`, part way along a run from `xa` to `xb`. */
function windowStop(level: WalkLevel, z: number, xa: number, xb: number, rand: Rand): RoutePoint {
  const w = MALL_WALKWAYS[level];
  const p = MALL_CROWD.windowPause;
  return {
    x: clearOfColumns(xa + (xb - xa) * between(rand, 0.2, 0.8)),
    y: mallLevelY(level),
    z: (z < 0 ? -1 : 1) * (w.window + between(rand, -0.2, 0.2)),
    pause: between(rand, p.min, p.max),
    facing: z < 0 ? SOUTH_FACE : NORTH_FACE,
  };
}

/** A run along a lane from `xa` to `xb`, with window stops if the lane is beside the shops. */
function run(
  level: WalkLevel,
  z: number,
  xa: number,
  xb: number,
  stops: number,
  rand: Rand,
): RoutePoint[] {
  const y = mallLevelY(level);
  const out: RoutePoint[] = [{ x: xa, y, z }];
  const ats = Array.from({ length: stops }, () => windowStop(level, z, xa, xb, rand)).sort(
    (a, b) => (xb > xa ? a.x - b.x : b.x - a.x),
  );
  for (const stop of ats) {
    out.push({ x: stop.x, y, z });
    out.push(stop);
    out.push({ x: stop.x, y, z });
  }
  out.push({ x: xb, y, z });
  return out;
}

/** One shopper's loop of a level's galleries. */
export function galleryLoop(level: WalkLevel, rand: Rand): RoutePoint[] {
  const w = MALL_WALKWAYS[level];
  const jitter = (): number => between(rand, -MALL_CROWD.laneJitter, MALL_CROWD.laneJitter);
  const south = w.lanes.filter((z) => z < 0);
  const north = w.lanes.filter((z) => z > 0);
  const counts = MALL_CROWD.windowStops;
  const stops = (): number => Math.round(between(rand, counts.min, counts.max));
  let points: RoutePoint[];
  if (rand() < MALL_CROWD.crossShare) {
    const c = [...w.crossings].sort((a, b) => a - b);
    const i = Math.floor(rand() * (c.length - 1));
    const j = i + 1 + Math.floor(rand() * (c.length - 1 - i));
    const xa = (c[i] ?? w.x0) + jitter();
    const xb = (c[j] ?? w.x1) + jitter();
    const za = (pickOf(rand, south) ?? -9) + jitter();
    const zb = (pickOf(rand, north) ?? 9) + jitter();
    points = [...run(level, za, xa, xb, stops(), rand), ...run(level, zb, xb, xa, stops(), rand)];
  } else {
    const side = rand() < 0.5 ? south : north;
    const span = w.x1 - w.x0;
    const length = between(rand, 0.3, 0.75) * span;
    /* On the ground floor the lane change stays east of the info desk and the talkers by the doors. */
    const west = level === 'g' ? MALL_INFO_DESK.x + MALL_INFO_DESK.radius + 0.8 : w.x0;
    const xa = clearOfColumns(Math.max(west, w.x0 + rand() * (span - length)));
    const xb = clearOfColumns(Math.min(w.x1, xa + length));
    const [za, zb] = side.map((z) => z + jitter());
    points = [
      ...run(level, za ?? -9, xa, xb, stops(), rand),
      ...run(level, zb ?? -10, xb, xa, stops(), rand),
    ];
  }
  /* Half go round the other way: a stop is still entered and left on its lane. */
  return rand() < 0.5 ? points : [...points].reverse();
}

/** The step surface of an escalator from its bottom comb to its top, as ridden points. */
function escalatorRide(def: EscalatorDef, upward: boolean): RoutePoint[] {
  const flat = ESCALATOR.flatSteps * ESCALATOR.stepDepth;
  const y0 = mallLevelY(def.from);
  const y1 = mallLevelY(def.to);
  const x = (along: number): number => def.x + def.heading * along;
  const up: RoutePoint[] = [
    { x: x(0), y: y0, z: def.z, ride: true },
    { x: x(flat), y: y0, z: def.z, ride: true },
    { x: x(ESCALATOR_RUN - flat), y: y1, z: def.z, ride: true },
    { x: x(ESCALATOR_RUN), y: y1, z: def.z },
  ];
  if (upward) return up;
  const down = [...up].reverse();
  return down.map((point, i) =>
    i < down.length - 1 ? { ...point, ride: true } : { ...point, ride: false },
  );
}

/** A step off the end of an escalator, onto the floor, and where they then walk to. */
function stepOff(end: RoutePoint, heading: number, metres: number): RoutePoint {
  return { x: end.x + heading * metres, y: end.y, z: end.z };
}

/**
 * Up one escalator of a pair and down the other, with a walk of the gallery
 * at the top: `pair` is the lower level of the pair, `g` or `l1`.
 */
export function escalatorLoop(pair: 'g' | 'l1', rand: Rand): RoutePoint[] {
  const defs = MALL_ESCALATORS.filter((e) => e.from === pair);
  const upDef = defs.find((e) => e.direction === 'up');
  const downDef = defs.find((e) => e.direction === 'down');
  if (upDef === undefined || downDef === undefined) return [];
  const up = escalatorRide(upDef, true);
  const down = escalatorRide(downDef, false);
  const top = upDef.to as WalkLevel;
  const bottom = upDef.from as WalkLevel;
  const upTop = up[up.length - 1];
  const downTop = down[0];
  const downBottom = down[down.length - 1];
  const upBottom = up[0];
  if (
    upTop === undefined ||
    downTop === undefined ||
    downBottom === undefined ||
    upBottom === undefined
  )
    return [];
  const h = upDef.heading;
  const yTop = mallLevelY(top);
  const yBottom = mallLevelY(bottom);
  const wt = MALL_WALKWAYS[top];
  const wb = MALL_WALKWAYS[bottom];
  /* At the top: off onto the bridge, out to a gallery, along it and back to the down escalator. */
  const crossTop = nearest(wt.crossings, upTop.x);
  const laneTop = (upDef.z < 0 ? -1 : 1) * Math.abs(pickOf(rand, wt.lanes) ?? 9.4);
  const along = (rand() < 0.5 ? -1 : 1) * between(rand, 4, 11);
  const topWalk: RoutePoint[] = [
    stepOff(upTop, h, 1.1),
    { x: crossTop, y: yTop, z: upDef.z * 2 },
    { x: crossTop, y: yTop, z: laneTop },
    {
      x: crossTop + along,
      y: yTop,
      z: laneTop,
      pause: between(rand, 0, 4),
      facing: laneTop < 0 ? SOUTH_FACE : NORTH_FACE,
    },
    { x: crossTop, y: yTop, z: laneTop },
    { x: crossTop, y: yTop, z: -laneTop },
    { x: crossTop, y: yTop, z: downDef.z * 2 },
    stepOff(downTop, h, 1.1),
  ];
  /* At the bottom: off, out round the nearest crossing, and back to the up escalator. */
  const crossBottom = nearest(wb.crossings, downBottom.x);
  /* The inner lane: the column line stands between it and the outer one. */
  const inner = Math.min(...wb.lanes.map(Math.abs));
  const laneBottom = (downDef.z < 0 ? -1 : 1) * inner;
  const bottomWalk: RoutePoint[] = [
    stepOff(downBottom, -h, 0.9),
    { x: downBottom.x - h * 0.5, y: yBottom, z: laneBottom },
    { x: crossBottom, y: yBottom, z: laneBottom },
    { x: crossBottom, y: yBottom, z: -laneBottom },
    { x: upBottom.x - h * 0.5, y: yBottom, z: -laneBottom },
    stepOff(upBottom, -h, 0.9),
  ];
  return [...up, ...topWalk, ...down, ...bottomWalk];
}

function nearest(list: readonly number[], x: number): number {
  return list.reduce((best, c) => (Math.abs(c - x) < Math.abs(best - x) ? c : best), list[0] ?? x);
}

/** A walk between the tables of the food hall and out to the gallery. */
export function hallLoop(rand: Rand): RoutePoint[] {
  const f = MALL_FOOD_COURT;
  const y = mallLevelY(f.level);
  const aisleX = f.hall.x0 + (f.hall.x1 - f.hall.x0) * between(rand, 0.25, 0.75);
  return [
    { x: 27.6, y, z: between(rand, -0.6, 0.6) },
    { x: aisleX, y, z: between(rand, -0.4, 0.4) },
    { x: foodHallTrayStop(), y, z: between(rand, -0.4, 0.4), pause: between(rand, 1, 4) },
    { x: aisleX, y, z: between(rand, -0.4, 0.4) },
  ];
}

/** A guard's beat: the whole length of a level, both sides, slowly. */
export function guardRound(level: WalkLevel): RoutePoint[] {
  const w = MALL_WALKWAYS[level];
  const y = mallLevelY(level);
  const c = [...w.crossings].sort((a, b) => a - b);
  const west = c[0] ?? w.x0;
  const east = c[c.length - 1] ?? w.x1;
  const inner = [...w.lanes].sort((a, b) => Math.abs(a) - Math.abs(b));
  const zs = inner[0] ?? -5.7;
  const zn = -zs;
  const pauses = MALL_CROWD.guardPause;
  return [
    { x: west, y, z: zs },
    { x: (west + east) / 2, y, z: zs, pause: pauses.middle, facing: SOUTH_FACE },
    { x: east, y, z: zs },
    { x: east, y, z: zn, pause: pauses.end, facing: -Math.PI / 2 },
    { x: (west + east) / 2, y, z: zn, pause: pauses.middle, facing: NORTH_FACE },
    { x: west, y, z: zn },
  ];
}

/** A cleaner's circuit: round the food hall's tables, or down the ground-floor spine. */
export function cleanerRound(where: 'hall' | 'spine'): RoutePoint[] {
  const pause = MALL_CROWD.cleanerPause;
  if (where === 'hall') {
    const f = MALL_FOOD_COURT;
    const y = mallLevelY(f.level);
    const spot = MALL_CLEAN_SPOTS.hall;
    return [
      { x: spot.x, y, z: -spot.z },
      { x: spot.x, y, z: spot.z, pause: pause.spot },
      { x: spot.x, y, z: 0.3 },
      { x: foodHallTrayStop(), y, z: 0.3, pause: pause.trays },
      { x: spot.x, y, z: -0.3 },
    ];
  }
  const w = MALL_WALKWAYS.g;
  const north = MALL_CLEAN_SPOTS.spineNorth;
  const south = MALL_CLEAN_SPOTS.spineSouth;
  return [
    { x: w.crossings[1] ?? -4, y: 0, z: north.z },
    { x: north.x, y: 0, z: north.z, pause: pause.spot },
    { x: w.crossings[3] ?? 28, y: 0, z: north.z },
    { x: w.crossings[3] ?? 28, y: 0, z: south.z },
    { x: south.x, y: 0, z: south.z, pause: pause.spot },
    { x: w.crossings[1] ?? -4, y: 0, z: south.z },
  ];
}
