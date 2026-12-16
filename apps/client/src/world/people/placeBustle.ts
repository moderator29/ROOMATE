/**
 * The passing crowd in any place, walked from its `bustle` (the founder, 16
 * December: "city vibes busy people around ... especially in malls
 * airports"). One module for every venue: the airport, the malls, the
 * shops and restaurants the places lane builds. A place only says where its
 * doors, stops and seats are (`packages/content/src/city/bustle.ts`).
 *
 * - **Visits.** Each person comes in by a door, makes the stops their trip
 *   picks, sits a while if it says so, and leaves by a door; then waits
 *   outside a little and comes back on a new trip. Whether they come in at
 *   all is decided at the door by the hour, so the place fills and empties
 *   with the day and nobody vanishes in the middle of the floor.
 * - **Routes** come from the interior's own walkability grid (`navGridFor`,
 *   what the player's click-to-move walks), with the place's staff, queues
 *   and seated visitors cut out of it, then pulled straight where the floor
 *   is clear. Nobody walks through a desk, a wall or a member of staff.
 * - **Seats** are shared out before anyone sits: each sitting anchor belongs
 *   to one person of the bustle, so two people never sit on one seat, and
 *   seats the place's own visitors use are nobody's.
 *
 * A pure function of the clock and the hour: every choice is seeded by the
 * place, the person and the visit, so every device draws the same picture.
 */

import {
  PLACE_BUSTLE,
  bustleBusyAt,
  type BustleCarry,
  type BustleDoor,
  type BustleRange,
  type BustleSeats,
  type BustleSpot,
  type BustleTrip,
  type PlaceBustleDef,
  type PlaceCrowdDef,
  type RestAnchor,
} from '@roomate/content';
import {
  createRng,
  findPath,
  makeCitizens,
  navGridFor,
  nextRandom,
  restAnchorsFor,
  seedFromString,
  type CitizenLook,
  type CrowdPerson,
  type NavGrid,
} from '@roomate/sim';
import { placeVisitors } from './crowdPlan.ts';

const DEG = Math.PI / 180;

interface Point {
  readonly x: number;
  readonly z: number;
}

/** A plain hash in [0, 1), seeded by a string. */
function unitOf(key: string): number {
  return nextRandom(createRng(seedFromString(key))).value;
}

function within(range: BustleRange, u: number): number {
  return range.min + (range.max - range.min) * u;
}

function pickWeighted<T>(
  items: readonly T[],
  weightOf: (item: T) => number,
  u: number,
): T | undefined {
  const total = items.reduce((sum, item) => sum + Math.max(0, weightOf(item)), 0);
  let cursor = u * total;
  for (const item of items) {
    cursor -= Math.max(0, weightOf(item));
    if (cursor < 0) return item;
  }
  return items[items.length - 1];
}

/* ------------------------------------------------------------------ */
/* The floor                                                            */
/* ------------------------------------------------------------------ */

/** The interior's grid, with the place's own people cut out of it. */
function floorOf(crowd: PlaceCrowdDef, taken: readonly Point[]): NavGrid {
  const base = navGridFor(crowd.interior);
  const walkable = new Uint8Array(base.walkable);
  const r = PLACE_BUSTLE.personClearM;
  for (const at of taken) {
    const c0 = Math.floor((at.x - r) / base.cell);
    const c1 = Math.floor((at.x + r) / base.cell);
    const r0 = Math.floor((at.z - r) / base.cell);
    const r1 = Math.floor((at.z + r) / base.cell);
    for (let row = Math.max(0, r0); row <= Math.min(base.rows - 1, r1); row += 1) {
      for (let col = Math.max(0, c0); col <= Math.min(base.cols - 1, c1); col += 1) {
        const x = (col + 0.5) * base.cell;
        const z = (row + 0.5) * base.cell;
        if (Math.hypot(x - at.x, z - at.z) <= r) walkable[row * base.cols + col] = 0;
      }
    }
  }
  return { ...base, walkable };
}

function walkableAt(grid: NavGrid, x: number, z: number): boolean {
  const col = Math.floor(x / grid.cell);
  const row = Math.floor(z / grid.cell);
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return false;
  return grid.walkable[row * grid.cols + col] === 1;
}

/** Whether the straight line between two points stays on the floor. */
function clearLine(grid: NavGrid, a: Point, b: Point): boolean {
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const step = grid.cell / 4;
  /* An end off the floor (a seat, a doorway) is let off for its first steps; an end on it is not. */
  const head = walkableAt(grid, a.x, a.z) ? 0 : Math.min(0.3, length / 2);
  const tail = walkableAt(grid, b.x, b.z) ? 0 : Math.min(0.3, length / 2);
  for (let d = head; d <= length - tail; d += step) {
    const k = d / length;
    if (!walkableAt(grid, a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false;
  }
  return true;
}

/**
 * The way from one point to another: the grid's corners, pulled straight
 * wherever the floor between allows. Null when there is no way at all.
 */
function routeOn(grid: NavGrid, a: Point, b: Point): readonly Point[] | null {
  if (clearLine(grid, a, b)) return [a, b];
  const corners = findPath(grid, a, b);
  if (corners.length === 0) return null;
  const points: Point[] = [a, ...corners, b];
  const pulled: Point[] = [a];
  let i = 0;
  while (i < points.length - 1) {
    let j = points.length - 1;
    while (j > i + 1) {
      const from = points[i];
      const to = points[j];
      if (from !== undefined && to !== undefined && clearLine(grid, from, to)) break;
      j -= 1;
    }
    const next = points[j];
    if (next !== undefined) pulled.push(next);
    i = j;
  }
  return pulled;
}

/* ------------------------------------------------------------------ */
/* A visit                                                              */
/* ------------------------------------------------------------------ */

/** One stretch of a visit: walking a path, or staying put. */
interface Leg {
  readonly start: number;
  readonly end: number;
  /** Walking: the points, and the pace. */
  readonly path: readonly Point[] | null;
  readonly pace: number;
  /** Staying: where, facing (radians), sitting at this height or standing. */
  readonly at: Point;
  readonly facing: number;
  readonly seatY: number | null;
  readonly busy: boolean;
}

interface Visit {
  readonly number: number;
  readonly start: number;
  /** When they are back outside: they are not drawn from here to `next`. */
  readonly out: number;
  readonly next: number;
  readonly legs: readonly Leg[];
  readonly carry: BustleCarry | null;
}

function lengthOf(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a !== undefined && b !== undefined) total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return total;
}

function outsideOf(door: BustleDoor): Point {
  return {
    x: door.x - Math.sin(door.inward * DEG) * door.outsideM,
    z: door.z - Math.cos(door.inward * DEG) * door.outsideM,
  };
}

/** A sitting anchor, with the point in front of it people walk to first. */
interface Seat {
  readonly key: string;
  readonly anchor: RestAnchor;
  readonly approach: Point;
}

export interface PlaceBustle {
  /** Everybody on show now. Rewritten in place by `step`. */
  readonly people: CrowdPerson[];
  /** The most people this place can show at once: the crowd's instance count. */
  readonly capacity: number;
  step(seconds: number, hour: number): void;
}

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

const LOOKS = 96;
const GROUND = {
  ways: [],
  stations: [{ id: 'home', kind: 'home' as const, x: 0, z: 0, facing: 0, way: 0, at: 0 }],
};

/**
 * The passing crowd for a place, or null when it has none. Routes and seats
 * are worked out once, here; `step` only reads them.
 */
export function createPlaceBustle(crowd: PlaceCrowdDef): PlaceBustle | null {
  const def = crowd.bustle;
  if (def === undefined || def.people <= 0) return null;
  return bustleOf(crowd, def);
}

function bustleOf(crowd: PlaceCrowdDef, def: PlaceBustleDef): PlaceBustle {
  const visitors = placeVisitors(crowd);
  const takenSeats = new Set<string>();
  const people: Point[] = [...crowd.posted];
  for (const place of visitors) {
    if (place.kind === 'seat') {
      takenSeats.add(`${place.objectId}#${place.seat}`);
      people.push(place.anchor);
    } else {
      people.push(place);
    }
  }
  for (const queue of crowd.queues ?? []) people.push(queue.served, ...queue.line);
  const grid = floorOf(crowd, people);

  const doors = new Map(def.doors.map((door) => [door.id, door]));
  const spots = new Map<string, BustleSpot>(def.spots.map((spot) => [spot.id, spot]));
  const groups = new Map<string, BustleSeats>(def.seats.map((group) => [group.id, group]));
  const objects = new Map(crowd.interior.objects.map((object) => [object.id, object]));

  /* Every free seat, numbered once across the place, then dealt out: seat j is person j's, modulo the crowd. */
  const seatsOf = new Map<string, Seat[][]>();
  let dealt = 0;
  for (const group of def.seats) {
    const hands: Seat[][] = Array.from({ length: def.people }, () => []);
    for (const objectId of group.objects) {
      const object = objects.get(objectId);
      if (object === undefined) continue;
      restAnchorsFor(object, 'sit').forEach((anchor, seat) => {
        const key = `${objectId}#${seat}`;
        if (takenSeats.has(key)) return;
        const approach = {
          x: anchor.x + Math.sin(anchor.facing * DEG) * PLACE_BUSTLE.seatApproachM,
          z: anchor.z + Math.cos(anchor.facing * DEG) * PLACE_BUSTLE.seatApproachM,
        };
        hands[dealt % def.people]?.push({ key, anchor, approach });
        dealt += 1;
      });
    }
    seatsOf.set(group.id, hands);
  }

  const routes = new Map<string, readonly Point[] | null>();
  const route = (a: Point, b: Point): readonly Point[] | null => {
    const key = `${a.x.toFixed(2)},${a.z.toFixed(2)}>${b.x.toFixed(2)},${b.z.toFixed(2)}`;
    let found = routes.get(key);
    if (found === undefined) {
      found = routeOn(grid, a, b);
      routes.set(key, found);
    }
    return found;
  };

  const looks: readonly CitizenLook[] = makeCitizens(def.seed, GROUND, LOOKS).map((c) => c.look);
  const paces = Array.from({ length: def.people }, (_, i) =>
    within(def.pace, unitOf(`${def.seed}:${i}:pace`)),
  );

  const plan = (person: number, number: number, start: number, hour: number): Visit => {
    const key = `${def.seed}:${person}:${number}`;
    const u = (salt: string): number => unitOf(`${key}:${salt}`);
    const offstage = within(PLACE_BUSTLE.offstage, u('offstage'));
    const wanted = Math.max(1, Math.round(def.people * bustleBusyAt(def, hour)));
    const idle: Visit = {
      number,
      start,
      out: start,
      next: start + PLACE_BUSTLE.idleSeconds + offstage,
      legs: [],
      carry: null,
    };
    if (person >= wanted) return idle;
    const trip = pickWeighted<BustleTrip>(def.trips, (t) => t.weight, u('trip'));
    if (trip === undefined) return idle;
    const from = doors.get(trip.from[Math.floor(u('from') * trip.from.length)] ?? '');
    const to = doors.get(trip.to[Math.floor(u('to') * trip.to.length)] ?? '');
    if (from === undefined || to === undefined) return idle;

    const pace = paces[person] ?? def.pace.min;
    const legs: Leg[] = [];
    let clock = start;
    let here: Point = outsideOf(from);
    const walk = (path: readonly Point[]): void => {
      const seconds = lengthOf(path) / pace;
      const last = path[path.length - 1] ?? here;
      legs.push({
        start: clock,
        end: clock + seconds,
        path,
        pace,
        at: last,
        facing: 0,
        seatY: null,
        busy: false,
      });
      clock += seconds;
      here = last;
    };
    const stay = (
      at: Point,
      facing: number,
      seconds: number,
      seatY: number | null,
      busy: boolean,
    ): void => {
      legs.push({
        start: clock,
        end: clock + seconds,
        path: null,
        pace: 0,
        at,
        facing,
        seatY,
        busy,
      });
      clock += seconds;
      here = at;
    };

    walk([here, from]);
    trip.steps.forEach((step, s) => {
      if (u(`step${s}`) >= (step.chance ?? 1)) return;
      const choice = step.at[Math.floor(u(`at${s}`) * step.at.length)] ?? '';
      const spot = spots.get(choice);
      if (spot !== undefined) {
        const angle = u(`angle${s}`) * Math.PI * 2;
        const reach = Math.sqrt(u(`reach${s}`)) * spot.spread;
        const target = { x: spot.x + Math.sin(angle) * reach, z: spot.z + Math.cos(angle) * reach };
        const path = route(here, target);
        if (path === null) return;
        walk(path);
        stay(
          target,
          spot.facing * DEG,
          within(spot.linger, u(`linger${s}`)),
          null,
          spot.busy === true,
        );
        return;
      }
      const group = groups.get(choice);
      const mine = seatsOf.get(choice)?.[person] ?? [];
      const seat = mine[Math.floor(u(`seat${s}`) * mine.length)];
      if (group === undefined || seat === undefined) return;
      const path = route(here, seat.approach);
      if (path === null) return;
      walk(path);
      walk([seat.approach, seat.anchor]);
      stay(
        seat.anchor,
        seat.anchor.facing * DEG,
        within(group.linger, u(`linger${s}`)),
        seat.anchor.surfaceY,
        false,
      );
      walk([seat.anchor, seat.approach]);
    });
    const out = route(here, to);
    if (out !== null) walk(out);
    walk([here, outsideOf(to)]);

    const carry = pickWeighted<[string, number]>(
      [
        ...Object.entries(trip.carry),
        ['none', Math.max(0, 1 - Object.values(trip.carry).reduce((a, b) => a + b, 0))],
      ],
      ([, share]) => share,
      u('carry'),
    );
    const carried = carry === undefined || carry[0] === 'none' ? null : (carry[0] as BustleCarry);
    return { number, start, out: clock, next: clock + offstage, legs, carry: carried };
  };

  const visits: (Visit | null)[] = Array.from({ length: def.people }, () => null);
  const records: (Live | null)[] = Array.from({ length: def.people }, () => null);
  const shown: CrowdPerson[] = [];

  const pose = (leg: Leg, t: number, out: Live): void => {
    if (leg.path === null) {
      out.x = leg.at.x;
      out.z = leg.at.z;
      out.facing = leg.facing;
      out.speed = 0;
      out.seatY = leg.seatY;
      out.activity = leg.seatY === null ? 'standing' : 'sitting';
      out.reason = leg.seatY === null ? (leg.busy ? 'checking' : 'waiting') : null;
      return;
    }
    let left = (t - leg.start) * leg.pace;
    out.speed = leg.pace;
    out.seatY = null;
    out.activity = 'walking';
    out.reason = null;
    for (let i = 1; i < leg.path.length; i += 1) {
      const a = leg.path[i - 1];
      const b = leg.path[i];
      if (a === undefined || b === undefined) continue;
      const span = Math.hypot(b.x - a.x, b.z - a.z);
      if (span > 1e-3) out.facing = Math.atan2(b.x - a.x, b.z - a.z);
      if (left <= span || i === leg.path.length - 1) {
        const k = span > 0 ? Math.min(1, left / span) : 1;
        out.x = a.x + (b.x - a.x) * k;
        out.z = a.z + (b.z - a.z) * k;
        return;
      }
      left -= span;
    }
  };

  return {
    people: shown,
    capacity: def.people + PLACE_BUSTLE.spare,
    step(seconds, hour) {
      shown.length = 0;
      for (let i = 0; i < def.people; i += 1) {
        let visit = visits[i];
        if (visit === null || visit === undefined || seconds < visit.start) {
          /* First sight: everybody already part-way through a visit, a different part each. */
          visit = plan(i, 0, seconds - unitOf(`${def.seed}:${i}:phase`) * 150, hour);
        }
        while (seconds >= visit.next) visit = plan(i, visit.number + 1, visit.next, hour);
        visits[i] = visit;
        if (seconds >= visit.out) continue;
        const leg = visit.legs.find((l) => seconds < l.end) ?? visit.legs[visit.legs.length - 1];
        if (leg === undefined) continue;
        let record = records[i];
        if (record === null || record === undefined) {
          const look =
            looks[Math.floor(unitOf(`${def.seed}:${i}:look`) * looks.length)] ?? looks[0];
          if (look === undefined) continue;
          record = {
            id: `${def.seed}:${i}`,
            index: i,
            tier: 'middle',
            x: 0,
            z: 0,
            facing: 0,
            speed: 0,
            activity: 'walking',
            look,
            workwear: null,
            seatY: null,
            reason: null,
          };
          records[i] = record;
        }
        if (visit.carry === null) delete record.carry;
        else record.carry = visit.carry;
        pose(leg, seconds, record);
        shown.push(record);
      }
    },
  };
}
