/**
 * The ground a crowd walks on, as plain data.
 *
 * A district knows about buildings and kerbs; the crowd only needs two
 * things from it — rings of pavement to walk along, and places worth walking
 * to. `packages/world` builds this out of a generated district
 * (`crowdGroundFor`); this file knows nothing about districts, three.js or
 * React, which is what lets the routines be tested without a renderer.
 *
 * Everything here is pure geometry: no clock, no randomness, no state.
 */

import type { StopKind } from '@roomate/content';
import type { Point } from '../navigate.js';

/** A closed ring of pavement. Walking off the end wraps to the start. */
export interface CrowdWay {
  readonly id: string;
  readonly points: readonly Point[];
  /** The buildings the ring goes round, with the room a body needs beside them. None on open ground. */
  readonly built?: readonly CrowdBuilding[];
}

/** One building's ground, square to the district, metres. */
export interface CrowdBuilding {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/** Somewhere a person has a reason to be. */
export interface CrowdStation {
  readonly id: string;
  readonly kind: StopKind;
  readonly x: number;
  readonly z: number;
  /** Which way they face when they stand here. Radians, 0 is +Z. */
  readonly facing: number;
  /** Which way its queue stretches, radians: behind whoever is served, unless it is said here. */
  readonly line?: number;
  /** Which ring this station hangs off, and the point on it nearest the door. */
  readonly way: number;
  readonly at: number;
  /**
   * When this counter trades, in minutes since midnight, if it trades at
   * all. A door, a bench and a patch of green have no hours and carry
   * none.
   *
   * Every venue in `packages/content` has had `hours` since the retail
   * layer was written and the crowd never saw them, so the market queue
   * formed at three in the morning in front of a counter whose keeper went
   * home at four in the afternoon.
   */
  readonly opens?: number;
  readonly closes?: number;
  /**
   * Who is behind this counter while it is open, and where they stand.
   *
   * A regular, in the founder's sense: a citizen with a fixed post, a name
   * and a reason to be there. Their shift *is* the venue's hours, so there
   * is no second timetable — when the counter shuts they go, and the
   * street has one fewer person in it.
   *
   * The position is worked out by whoever builds the ground, because only
   * that side knows how deep a counter is.
   */
  readonly keeper?: CrowdKeeper;
  /**
   * How high off the pavement somebody sits here, in metres.
   *
   * A bench, and nothing else so far. The simulation must not know what a
   * bench looks like, so it arrives as one number from whoever builds the
   * ground — the same bargain `CrowdBlock` makes. Without it the renderer
   * had no seat to put anybody on and settled a sitting figure by a fixed
   * 0.3 m instead, which put them a third of a metre **under** the paving
   * with the seat slab through their waist.
   */
  readonly seatY?: number;
}

/** The person who keeps a counter, as the crowd needs them. */
export interface CrowdKeeper {
  readonly id: string;
  readonly name: string;
  /** Flat Lambert colours, the same language the rest of the crowd uses. */
  readonly fur: string;
  readonly outfit: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/**
 * Whether this station is trading at this minute of the day.
 *
 * Hours that run past midnight read the way a person reads them: a counter
 * open 20:00 to 02:00 is open at one. A station with no hours is always
 * available, because a bench is.
 */
export function stationOpenAt(station: CrowdStation, minuteOfDay: number): boolean {
  const { opens, closes } = station;
  if (opens === undefined || closes === undefined || opens === closes) return true;
  const now = ((minuteOfDay % 1440) + 1440) % 1440;
  return opens < closes ? now >= opens && now < closes : now >= opens || now < closes;
}

/**
 * A box on the pavement nobody may stand in.
 *
 * The simulation must not know what a market stall is, so a stall arrives
 * here as four numbers. Without them the crowd walked through the
 * counters: eleven of ninety-seven people were inside one at one in the
 * afternoon, two of them chatting, which photographed as heads lying on
 * the countertop.
 */
export interface CrowdBlock {
  readonly x: number;
  readonly z: number;
  /** Half-extent along the box's own length and through its depth. */
  readonly halfAlong: number;
  readonly halfThrough: number;
  /** Radians about Y, 0 is +Z: the way `through` points. */
  readonly facing: number;
  /**
   * Set where the far side is staff only: how far behind the middle it goes,
   * metres. Anybody in there comes out of the front, never the nearer face,
   * which is how shoppers came to stand beside the keeper.
   */
  readonly behind?: number;
  /**
   * With `behind`: how far to each side the way round it starts, metres. The
   * front slants back to the wall over it, so somebody coming along the
   * pavement curves out round the counter instead of stepping sideways at it.
   */
  readonly approach?: number;
}

/**
 * A zebra the townsfolk cross at: its two kerbs, as points on or beside
 * the pavement rings either side. Given, a walk from one block to another
 * goes over the road on a zebra, never on the diagonal through a junction
 * or between the parked cars; left out, people cross where the two
 * pavements come nearest, as before.
 */
export interface CrowdCrossing {
  readonly a: Point;
  readonly b: Point;
}

export interface CrowdGround {
  readonly ways: readonly CrowdWay[];
  readonly stations: readonly CrowdStation[];
  /** Optional: ground with nothing standing on it needs none. */
  readonly blocks?: readonly CrowdBlock[];
  /** Optional: where the road is crossed. */
  readonly crossings?: readonly CrowdCrossing[];
}

/** A kerb end this far from a ring at most is on that ring. */
const CROSSING_REACH_M = 3.5;

/** A zebra from one ring to another: the kerb on each, and the ring point beside it. */
interface Hop {
  readonly from: number;
  readonly to: number;
  readonly near: Point;
  readonly far: Point;
  readonly nearAt: number;
  readonly farAt: number;
}

const HOPS = new WeakMap<CrowdGround, readonly Hop[]>();

function nearestWayOf(ground: CrowdGround, p: Point): { way: number; at: number; d: number } {
  let best = { way: -1, at: 0, d: Number.POSITIVE_INFINITY };
  ground.ways.forEach((way, index) => {
    const at = nearestPointOn(way, p.x, p.z);
    const point = way.points[at];
    if (point === undefined) return;
    const d = Math.hypot(point.x - p.x, point.z - p.z);
    if (d < best.d) best = { way: index, at, d };
  });
  return best;
}

/** Every zebra, both ways round, worked out once per ground. */
function hopsOf(ground: CrowdGround): readonly Hop[] {
  const known = HOPS.get(ground);
  if (known !== undefined) return known;
  const hops: Hop[] = [];
  for (const crossing of ground.crossings ?? []) {
    const a = nearestWayOf(ground, crossing.a);
    const b = nearestWayOf(ground, crossing.b);
    if (a.way < 0 || b.way < 0 || a.way === b.way) continue;
    if (a.d > CROSSING_REACH_M || b.d > CROSSING_REACH_M) continue;
    hops.push({
      from: a.way,
      to: b.way,
      near: crossing.a,
      far: crossing.b,
      nearAt: a.at,
      farAt: b.at,
    });
    hops.push({
      from: b.way,
      to: a.way,
      near: crossing.b,
      far: crossing.a,
      nearAt: b.at,
      farAt: a.at,
    });
  }
  HOPS.set(ground, hops);
  return hops;
}

/** A block with its turn worked out once, and the radius of a circle round it. */
interface IndexedBlock {
  readonly block: CrowdBlock;
  readonly sin: number;
  readonly cos: number;
}

/**
 * The blocks bucketed by a coarse grid, so a person asks only the stalls and
 * cars near them whether they are standing inside one.
 *
 * Every person was checked against every block, twice a spacing pass, and
 * Market Row has ninety of them: about a third of a crowd tick went on
 * asking a person at one end of the district about a car at the other.
 */
interface BlockIndex {
  readonly cell: number;
  readonly cells: ReadonlyMap<number, readonly IndexedBlock[]>;
}

/** Metres a block-index cell is wide: a stall or two, never the whole street. */
const BLOCK_CELL_METRES = 6;

function blockCellKey(cx: number, cz: number): number {
  return (cx + 32768) * 65536 + (cz + 32768);
}

/**
 * Built once per list of blocks and kept beside it. A district's blocks are
 * fixed for as long as its ground is, so the cache is the ground's own
 * lifetime; a WeakMap lets it go when the ground does.
 */
const INDEXES = new WeakMap<readonly CrowdBlock[], BlockIndex>();

function indexOf(blocks: readonly CrowdBlock[]): BlockIndex {
  const known = INDEXES.get(blocks);
  if (known !== undefined) return known;
  const cell = BLOCK_CELL_METRES;
  const cells = new Map<number, IndexedBlock[]>();
  for (const block of blocks) {
    const entry = { block, sin: Math.sin(block.facing), cos: Math.cos(block.facing) };
    const reach = Math.hypot(
      block.halfAlong + (block.approach ?? 0),
      Math.max(block.halfThrough, block.behind ?? 0),
    );
    const x0 = Math.floor((block.x - reach) / cell);
    const x1 = Math.floor((block.x + reach) / cell);
    const z0 = Math.floor((block.z - reach) / cell);
    const z1 = Math.floor((block.z + reach) / cell);
    for (let cx = x0; cx <= x1; cx += 1) {
      for (let cz = z0; cz <= z1; cz += 1) {
        const key = blockCellKey(cx, cz);
        const bucket = cells.get(key);
        if (bucket === undefined) cells.set(key, [entry]);
        else bucket.push(entry);
      }
    }
  }
  const index = { cell, cells };
  INDEXES.set(blocks, index);
  return index;
}

/**
 * The nearest point outside every block, starting from where somebody is.
 *
 * Pushed out through the near face, so a person who ends up inside a stall
 * steps out of the side they are closest to rather than teleporting round
 * it. Only the blocks bucketed in the cell they are standing in are asked;
 * if stepping out of one puts them in another cell, that cell is asked too.
 * Pure: no clock, no randomness (the index is a cache, not state).
 */
export function outOfBlocks(
  blocks: readonly CrowdBlock[] | undefined,
  x: number,
  z: number,
  /** Only the ones with a staff side: the shop counters. */
  staffedOnly = false,
): Point {
  if (blocks === undefined || blocks.length === 0) return { x, z };
  const index = indexOf(blocks);
  let outX = x;
  let outZ = z;
  let lastKey = Number.NaN;
  for (let round = 0; round < 3; round += 1) {
    const key = blockCellKey(Math.floor(outX / index.cell), Math.floor(outZ / index.cell));
    if (key === lastKey) break;
    lastKey = key;
    const bucket = index.cells.get(key);
    if (bucket === undefined) break;
    for (const { block, sin, cos } of bucket) {
      if (staffedOnly && block.behind === undefined) continue;
      const dx = outX - block.x;
      const dz = outZ - block.z;
      const along = dx * cos - dz * sin;
      const through = dx * sin + dz * cos;
      const { approach = 0, behind } = block;
      const past = Math.abs(along) - block.halfAlong;
      if (past > approach) continue;
      if (behind !== undefined) {
        const slant = past > 0 ? (past / approach) * (block.halfThrough + behind) : 0;
        const shift = block.halfThrough - slant - through;
        if (shift <= 0 || through < -behind) continue;
        outX += shift * sin;
        outZ += shift * cos;
        continue;
      }
      if (Math.abs(through) > block.halfThrough) continue;
      const side = through >= 0 ? 1 : -1;
      const shift = side * block.halfThrough - through;
      outX += shift * sin;
      outZ += shift * cos;
    }
  }
  return { x: outX, z: outZ };
}

export function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** Total length of a polyline, in metres. */
export function pathLength(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const from = path[i - 1];
    const to = path[i];
    if (from === undefined || to === undefined) continue;
    total += distanceBetween(from, to);
  }
  return total;
}

export interface PathPose {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, 0 is +Z, facing along the path. */
  readonly facing: number;
}

/**
 * Where you are after walking `metres` along a polyline, and which way you
 * are pointing. Past the end you stand at the end, facing the last leg.
 */
export function poseAlong(path: readonly Point[], metres: number): PathPose {
  const first = path[0];
  if (first === undefined) return { x: 0, z: 0, facing: 0 };
  if (path.length === 1) return { x: first.x, z: first.z, facing: 0 };

  let left = Math.max(0, metres);
  for (let i = 1; i < path.length; i += 1) {
    const from = path[i - 1];
    const to = path[i];
    if (from === undefined || to === undefined) continue;
    const leg = distanceBetween(from, to);
    const facing = Math.atan2(to.x - from.x, to.z - from.z);
    if (left <= leg || i === path.length - 1) {
      const t = leg === 0 ? 1 : Math.min(1, left / leg);
      return { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t, facing };
    }
    left -= leg;
  }
  const last = path[path.length - 1] ?? first;
  return { x: last.x, z: last.z, facing: 0 };
}

/** The index of the ring point nearest a position. Ties take the lower index. */
export function nearestPointOn(way: CrowdWay, x: number, z: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  way.points.forEach((point, index) => {
    const distance = Math.hypot(point.x - x, point.z - z);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/**
 * The `count` points of a ring nearest a position, nearest first.
 *
 * Where a person leaves one pavement for another. There was only ever one
 * answer to that — the single nearest point — so every citizen making the
 * same journey left their own pavement at the same metre and walked the
 * same arc, which is how a district ends up with crowded pavements and bare
 * ones. A handful of candidates is a street where people cross where it
 * suits them. Ties take the lower index, so the list is the same on every
 * machine.
 */
export function nearestPointsOn(
  way: CrowdWay,
  x: number,
  z: number,
  count: number,
): readonly number[] {
  const ranked = way.points
    .map((point, index) => ({ index, distance: Math.hypot(point.x - x, point.z - z) }))
    .sort((a, b) => (a.distance === b.distance ? a.index - b.index : a.distance - b.distance));
  return ranked.slice(0, Math.max(1, count)).map((entry) => entry.index);
}

/** One way round a ring, from one point index to another, in a given direction. */
function arcOneWay(way: CrowdWay, from: number, step: 1 | -1, steps: number): readonly Point[] {
  const count = way.points.length;
  const out: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const point = way.points[(from + step * i + count * (steps + 1)) % count];
    if (point !== undefined) out.push(point);
  }
  return out;
}

/**
 * A way round a ring, from one point index to another.
 *
 * The shorter way by default. Deterministic to the last tie: an exact
 * half-ring always goes forwards, so two machines never walk the same person
 * round opposite sides of a block.
 *
 * `longWayMaxExtraMetres` is the other side of the block, for whoever asks
 * for it: people do not all walk the same side of a block, and when every
 * walk between two places took the same arc, two of the district's twelve
 * pavements carried fifty-nine per cent of all the walking on it. Bounded,
 * and bounded in metres rather than in points, because the long way round a
 * big block is not a scenic route — it is somebody who has lost their mind.
 * Given nothing, or given a detour that costs more than the bound, the
 * answer is the short way, exactly as before.
 */
export function arcPath(
  way: CrowdWay,
  from: number,
  to: number,
  longWayMaxExtraMetres?: number,
): readonly Point[] {
  const count = way.points.length;
  if (count === 0) return [];
  const forwards = (to - from + count) % count;
  const backwards = (from - to + count) % count;
  const shortStep: 1 | -1 = forwards <= backwards ? 1 : -1;
  const shortSteps = forwards <= backwards ? forwards : backwards;
  const short = arcOneWay(way, from, shortStep, shortSteps);
  if (longWayMaxExtraMetres === undefined) return short;

  const long = arcOneWay(way, from, shortStep === 1 ? -1 : 1, count - shortSteps);
  const extra = pathLength(long) - pathLength(short);
  return extra >= 0 && extra <= longWayMaxExtraMetres ? long : short;
}

/**
 * A walk from one station to another: along the pavement, across the road at
 * the narrowest point, along the next pavement. Three segments at most, which
 * is what a person on a grid of streets actually does, and cheap enough to
 * build once for every citizen's whole day.
 */
/**
 * One person's own way of walking a route, rather than everybody's.
 *
 * Two numbers, both already rolled by whoever asks: which of the candidate
 * crossings they use, and whether they go the long way round a block. Given
 * nothing, the route is the one plain shortest line it always was, which is
 * what keeps this file free of dice.
 */
export interface RouteVariation {
  /** Which candidate crossing to take. Taken modulo how many there are. */
  readonly crossing: number;
  readonly crossingChoices: number;
  readonly longWay: boolean;
  readonly longWayMaxExtraMetres: number;
}

export function routeBetween(
  ground: CrowdGround,
  from: CrowdStation,
  to: CrowdStation,
  variation?: RouteVariation,
): readonly Point[] {
  const fromWay = ground.ways[from.way];
  const toWay = ground.ways[to.way];
  if (fromWay === undefined || toWay === undefined) {
    return [
      { x: from.x, z: from.z },
      { x: to.x, z: to.z },
    ];
  }

  const start: Point = { x: from.x, z: from.z };
  const end: Point = { x: to.x, z: to.z };
  const longWay =
    variation !== undefined && variation.longWay ? variation.longWayMaxExtraMetres : undefined;

  if (from.way === to.way) {
    return [start, ...arcPath(fromWay, from.at, to.at, longWay), end];
  }

  const zebra = viaZebras(ground, from, to, variation, longWay);
  if (zebra !== null) return zebra;

  // Cross where the two pavements come near each other, so the crossing
  // reads as a crossing rather than a walk through a building — but not all
  // at the same metre, which is what `RouteVariation` is for.
  const candidates =
    variation === undefined
      ? [nearestPointOn(fromWay, to.x, to.z)]
      : nearestPointsOn(fromWay, to.x, to.z, variation.crossingChoices);
  const picked = Math.abs(variation?.crossing ?? 0) % candidates.length;
  const leaveAt = candidates[picked] ?? nearestPointOn(fromWay, to.x, to.z);
  const leave = fromWay.points[leaveAt];
  const joinAt = leave === undefined ? to.at : nearestPointOn(toWay, leave.x, leave.z);
  return [
    start,
    ...arcPath(fromWay, from.at, leaveAt, longWay),
    ...arcPath(toWay, joinAt, to.at, longWay),
    end,
  ];
}

/**
 * The cheapest chain of zebras from a first one to the destination's ring,
 * by straight distance walked (Dijkstra over the zebras: a district has a
 * few dozen). Null when that first zebra leads nowhere useful.
 */
function chainFrom(
  hops: readonly Hop[],
  firstIndex: number,
  startCost: number,
  toWay: number,
  end: Point,
): { cost: number; legs: readonly Hop[] } | null {
  const cost = hops.map(() => Number.POSITIVE_INFINITY);
  const prev = hops.map(() => -1);
  const done = hops.map(() => false);
  cost[firstIndex] = startCost;
  let best = { cost: Number.POSITIVE_INFINITY, last: -1 };
  for (;;) {
    let at = -1;
    for (let i = 0; i < hops.length; i += 1) {
      if (!done[i] && (cost[i] ?? Infinity) < (at < 0 ? Infinity : (cost[at] ?? Infinity))) at = i;
    }
    if (at < 0 || (cost[at] ?? Infinity) >= best.cost) break;
    done[at] = true;
    const hop = hops[at];
    if (hop === undefined) break;
    const here = cost[at] ?? Infinity;
    if (hop.to === toWay) {
      const total = here + distanceBetween(hop.far, end);
      if (total < best.cost) best = { cost: total, last: at };
      continue;
    }
    hops.forEach((next, j) => {
      if (done[j] || next.from !== hop.to || next.to === hop.from) return;
      const through =
        here + distanceBetween(hop.far, next.near) + distanceBetween(next.near, next.far);
      if (through < (cost[j] ?? Infinity)) {
        cost[j] = through;
        prev[j] = at;
      }
    });
  }
  if (best.last < 0) return null;
  const legs: Hop[] = [];
  for (let i = best.last; i >= 0; i = prev[i] ?? -1) {
    const hop = hops[i];
    if (hop !== undefined) legs.unshift(hop);
    if (i === firstIndex) break;
  }
  return { cost: best.cost, legs };
}

/**
 * A walk from one ring to another over the road's zebras: one zebra when
 * the two blocks face each other across a street, a chain of them by way
 * of the blocks between otherwise. The cheapest few by straight
 * distance, picked between by the person's own `variation`, so a
 * district's walkers spread over its zebras. Null when no zebra joins them.
 */
function viaZebras(
  ground: CrowdGround,
  from: CrowdStation,
  to: CrowdStation,
  variation: RouteVariation | undefined,
  longWay: number | undefined,
): readonly Point[] | null {
  const hops = hopsOf(ground);
  if (hops.length === 0) return null;
  const start: Point = { x: from.x, z: from.z };
  const end: Point = { x: to.x, z: to.z };
  const routes: { cost: number; legs: readonly Hop[] }[] = [];
  hops.forEach((first, index) => {
    if (first.from !== from.way) return;
    const toFirst = distanceBetween(start, first.near) + distanceBetween(first.near, first.far);
    const chain = chainFrom(hops, index, toFirst, to.way, end);
    if (chain !== null) routes.push(chain);
  });
  if (routes.length === 0) return null;
  routes.sort((a, b) => a.cost - b.cost);
  const choices = Math.min(routes.length, Math.max(1, variation?.crossingChoices ?? 1));
  const picked = routes[Math.abs(variation?.crossing ?? 0) % choices] ?? routes[0];
  if (picked === undefined) return null;

  const path: Point[] = [start];
  let way = from.way;
  let at = from.at;
  for (const hop of picked.legs) {
    const ring = ground.ways[way];
    if (ring === undefined) return null;
    path.push(...arcPath(ring, at, hop.nearAt, longWay), hop.near, hop.far);
    way = hop.to;
    at = hop.farAt;
  }
  const last = ground.ways[way];
  if (last === undefined) return null;
  path.push(...arcPath(last, at, to.at, longWay), end);
  return path;
}
