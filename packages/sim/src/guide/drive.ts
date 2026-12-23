/**
 * The way by road: from where the car stands, down the lanes that are painted,
 * to a free place at the kerb nearest the door.
 *
 * It ends at a parking place and not at the door, because that is where the
 * drive ends. The walk from the car is the next leg (`trip.ts`), and its
 * length is weighed here, so the guide does not send a driver to the far side
 * of a boulevard to save ten metres of petrol.
 */

import { GUIDE_DRIVE, GUIDE_PARKING } from '@roomate/content';
import { lengthOf, apartM, type GuidePoint } from './area.js';
import {
  headingBetween,
  sliceLine,
  type DriveLane,
  type DriveNet,
  type ParkingSpot,
} from './lanes.js';

export type TurnWay = 'left' | 'right' | 'straight' | 'back';

/** A junction passed through on the way, or the turn made to set off. */
export interface DriveTurn {
  readonly way: TurnWay;
  /** Metres along the route where it begins. */
  readonly along: number;
  readonly at: GuidePoint;
  /** The stretch of road turned into. */
  readonly onto: string;
}

export interface DriveRoute {
  readonly kind: 'drive';
  readonly area: string;
  readonly points: readonly GuidePoint[];
  readonly metres: number;
  readonly turns: readonly DriveTurn[];
  readonly park: ParkingSpot;
}

export interface CarPose extends GuidePoint {
  /** Radians about y: the way the nose points. */
  readonly facing: number;
}

/** Which way a heading turns into another, for somebody looking along the first. */
export function turnBetween(from: GuidePoint, to: GuidePoint): TurnWay {
  const ahead = from.x * to.x + from.z * to.z;
  const right = -from.z * to.x + from.x * to.z;
  if (ahead < -0.7) return 'back';
  if (ahead > 0.8) return 'straight';
  return right > 0 ? 'right' : 'left';
}

/** Where a point falls along a lane, and how far off it is. */
function fallsOn(lane: DriveLane, at: GuidePoint): { along: number; off: number } {
  let walked = 0;
  let best = { along: 0, off: Number.POSITIVE_INFINITY };
  for (let k = 1; k < lane.points.length; k += 1) {
    const a = lane.points[k - 1];
    const b = lane.points[k];
    if (a === undefined || b === undefined) continue;
    const span = apartM(a, b);
    const dir = headingBetween(a, b);
    const t = Math.min(span, Math.max(0, (at.x - a.x) * dir.x + (at.z - a.z) * dir.z));
    const off = apartM(at, { x: a.x + dir.x * t, z: a.z + dir.z * t });
    if (off < best.off) best = { along: walked + t, off };
    walked += span;
  }
  return best;
}

/** The curve from the end of one lane to the start of the next. */
function through(from: DriveLane, to: DriveLane): readonly GuidePoint[] {
  const a = from.points[from.points.length - 1];
  const b = to.points[0];
  if (a === undefined || b === undefined) return [];
  const dir = from.comes;
  const cross = dir.x * to.sets.z - dir.z * to.sets.x;
  /* Where the two lanes would meet if each ran on; for a turn about, a bulge ahead. */
  const reach =
    Math.abs(cross) > 0.05
      ? ((b.x - a.x) * to.sets.z - (b.z - a.z) * to.sets.x) / cross
      : turnBetween(dir, to.sets) === 'back'
        ? apartM(a, b)
        : apartM(a, b) / 2;
  const bend = { x: a.x + dir.x * reach, z: a.z + dir.z * reach };
  const curve: GuidePoint[] = [];
  for (let k = 1; k < GUIDE_DRIVE.turnSteps; k += 1) {
    const t = k / GUIDE_DRIVE.turnSteps;
    const u = 1 - t;
    curve.push({
      x: u * u * a.x + 2 * u * t * bend.x + t * t * b.x,
      z: u * u * a.z + 2 * u * t * bend.z + t * t * b.z,
    });
  }
  return curve;
}

/** The lanes that may follow a lane: any way on, and back only where the road ends. */
export function lanesAfter(net: DriveNet, lane: DriveLane): readonly DriveLane[] {
  if (lane.turnsBack) {
    return net.lanes.filter((other) => other.segment === lane.segment && other.id !== lane.id);
  }
  return (net.leaving.get(lane.to) ?? []).filter((other) => other.segment !== lane.segment);
}

function joinCost(net: DriveNet, from: DriveLane, to: DriveLane): number {
  const turn = GUIDE_DRIVE.turnCostM[turnBetween(from.comes, to.sets)];
  const lights = net.nodes.get(from.to)?.control === 'signals' ? GUIDE_DRIVE.signalCostM : 0;
  return turn + lights + lengthOf(through(from, to));
}

interface Start {
  readonly lane: DriveLane;
  readonly along: number;
  readonly cost: number;
  readonly turnsRound: boolean;
}

/** The lanes a car may set off down from where it stands. */
function startsFrom(net: DriveNet, car: CarPose): readonly Start[] {
  const nose = { x: Math.sin(car.facing), z: Math.cos(car.facing) };
  const falls = net.lanes.map((lane) => ({ lane, ...fallsOn(lane, car) }));
  const nearest = Math.min(...falls.map((fall) => fall.off));
  if (nearest > GUIDE_DRIVE.joinM) return [];
  const own = falls.find((fall) => fall.off === nearest)?.lane.segment;
  return falls
    .filter((fall) => fall.lane.segment === own)
    .map(({ lane, along, off }) => {
      const against = nose.x * lane.sets.x + nose.z * lane.sets.z < -0.2;
      return {
        lane,
        along,
        cost: off + (against ? GUIDE_DRIVE.wrongWayCostM : 0),
        turnsRound: against,
      };
    });
}

/** The free place on a lane, past a distance along it, with the shortest walk. */
function bestBay(
  lane: DriveLane,
  door: GuidePoint,
  past: number,
): { bay: ParkingSpot; cost: number } | null {
  let best: { bay: ParkingSpot; cost: number } | null = null;
  for (const bay of lane.bays) {
    if (bay.along < past) continue;
    const cost = bay.along - past + apartM(bay, door) * GUIDE_DRIVE.walkWorth;
    if (best === null || cost < best.cost) best = { bay, cost };
  }
  return best;
}

/** The way by road to the best free place near a door, or null when there is none. */
export function driveRoute(net: DriveNet, car: CarPose, door: GuidePoint): DriveRoute | null {
  const index = new Map(net.lanes.map((lane, k) => [lane.id, k] as const));
  const spent = net.lanes.map(() => Number.POSITIVE_INFINITY);
  const before: (number | null)[] = net.lanes.map(() => null);
  const done = net.lanes.map(() => false);
  const starts = startsFrom(net, car);

  let best: { cost: number; start: Start; chain: readonly number[]; bay: ParkingSpot } | null =
    null;
  /* Ends that need no junction at all: a place further down the same road. */
  for (const start of starts) {
    const found = bestBay(start.lane, door, start.along);
    if (found === null) continue;
    const cost = start.cost + found.cost;
    if (best === null || cost < best.cost) best = { cost, start, chain: [], bay: found.bay };
  }

  const firstOf = new Map<number, Start>();
  for (const start of starts) {
    for (const next of lanesAfter(net, start.lane)) {
      const k = index.get(next.id);
      if (k === undefined) continue;
      const cost = start.cost + (start.lane.metres - start.along) + joinCost(net, start.lane, next);
      if (cost >= (spent[k] ?? 0)) continue;
      spent[k] = cost;
      before[k] = null;
      firstOf.set(k, start);
    }
  }
  for (;;) {
    let at = -1;
    let least = Number.POSITIVE_INFINITY;
    spent.forEach((cost, k) => {
      if (done[k] !== true && cost < least) {
        least = cost;
        at = k;
      }
    });
    const lane = net.lanes[at];
    if (lane === undefined || (best !== null && least >= best.cost)) break;
    done[at] = true;
    const found = bestBay(lane, door, 0);
    if (found !== null && (best === null || least + found.cost < best.cost)) {
      const chain: number[] = [];
      for (let k: number | null = at; k !== null; k = before[k] ?? null) chain.unshift(k);
      const start = firstOf.get(chain[0] ?? -1);
      if (start !== undefined) best = { cost: least + found.cost, start, chain, bay: found.bay };
    }
    for (const next of lanesAfter(net, lane)) {
      const k = index.get(next.id);
      if (k === undefined || done[k] === true) continue;
      const cost = least + lane.metres + joinCost(net, lane, next);
      if (cost >= (spent[k] ?? 0)) continue;
      spent[k] = cost;
      before[k] = at;
      firstOf.delete(k);
    }
  }
  if (best === null) return null;
  const chain = best.chain.flatMap((k) => net.lanes[k] ?? []);
  return drawn(net, car, best.start, chain, best.bay);
}

function drawn(
  net: DriveNet,
  car: CarPose,
  start: Start,
  chain: readonly DriveLane[],
  bay: ParkingSpot,
): DriveRoute {
  const points: GuidePoint[] = [{ x: car.x, z: car.z }];
  const turns: DriveTurn[] = [];
  const put = (more: readonly GuidePoint[]): void => {
    for (const point of more) {
      const last = points[points.length - 1];
      if (last === undefined || apartM(last, point) > 0.05) points.push(point);
    }
  };
  if (start.turnsRound) {
    /* Said until he is round and rolling the right way, not only before he has begun. */
    turns.push({
      way: 'back',
      along: GUIDE_DRIVE.turnRoundM,
      at: { x: car.x, z: car.z },
      onto: start.lane.segment,
    });
  }
  const until = chain.length === 0 ? bay.along : start.lane.metres;
  /* Out of the kerb and into the lane over a few metres, not sideways. */
  put(sliceLine(start.lane.points, Math.min(until, start.along + 4), until));
  let lane = start.lane;
  chain.forEach((next, k) => {
    const at = lane.points[lane.points.length - 1];
    if (at !== undefined) {
      turns.push({
        way: turnBetween(lane.comes, next.sets),
        along: lengthOf(points),
        at,
        onto: next.segment,
      });
    }
    put(through(lane, next));
    put(sliceLine(next.points, 0, k === chain.length - 1 ? bay.along : next.metres));
    lane = next;
  });
  /* Turning round comes before the junction, however near the junction is. */
  const [round, after] = turns;
  if (round?.way === 'back' && after !== undefined && after.along <= round.along) {
    turns[0] = { ...round, along: after.along / 2 };
  }
  /* Pull in over the last few metres. */
  const last = points[points.length - 1];
  const from = points[points.length - 2];
  if (last !== undefined && from !== undefined) {
    const back = Math.min(GUIDE_PARKING.pullInM, apartM(from, last) * 0.8);
    const dir = headingBetween(from, last);
    points[points.length - 1] = { x: last.x - dir.x * back, z: last.z - dir.z * back };
  }
  put([{ x: bay.x, z: bay.z }]);
  return {
    kind: 'drive',
    area: net.area,
    points,
    metres: lengthOf(points),
    turns,
    park: bay,
  };
}
