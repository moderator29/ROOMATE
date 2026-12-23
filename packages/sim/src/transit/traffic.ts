/**
 * Traffic: vehicles that follow a lane, keep a gap, and stop for a raccoon.
 *
 * Each lane is a ring. A vehicle that runs off one end comes back on at the
 * other, which is how sixteen masses read as a city instead of as sixteen
 * masses, and it means spacing is one piece of arithmetic — the gap to the
 * vehicle in front, measured around the ring — rather than a special case at
 * the kerb. Nothing drives through anything: the gap rule holds between
 * vehicles, and a circle around each raccoon is a thing traffic will not
 * enter.
 *
 * Pure and deterministic. The only randomness is the seeded generator in
 * `core/rng.ts`, carried on the state, so the same seed and the same hour
 * give the same street on every device. No `Math.random`, no `Date.now`, no
 * timers, and no three.js: the client reads positions out and draws them.
 *
 * Metres and seconds. Tuning lives in `packages/content/src/transit`.
 */

import {
  NOT_WAITING,
  corridorGap,
  corridorSpan,
  speedForGap,
  stepYieldWait,
  type YieldWait,
} from './yield.js';
import {
  TRAFFIC,
  TRAFFIC_MIX,
  TRAFFIC_SIGNALS,
  trafficDensityAt,
  vehicleKind,
  type VehicleKind,
  type VehicleKindId,
} from '@roomate/content';
import { createRng, nextInt, nextRandom, seedFromString, type RngState } from '../core/rng.js';
import {
  signalAspect,
  stopLineSlackM,
  trafficJunctions,
  type JunctionApproach,
  type SignalNode,
  type TrafficJunction,
} from './signals.js';

/** One direction of one street, as a ring a vehicle runs round. */
export interface TrafficLane {
  readonly id: string;
  readonly fromX: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toZ: number;
  /** Metres from one end to the other. */
  readonly length: number;
  /**
   * Right of way at a crossing. Higher goes first.
   *
   * A fixed order rather than whoever happens to be nearer, because a rule
   * that changes while two vehicles are approaching each other is a rule
   * that makes both of them brake too late. A main road has right of way
   * over a side street, which is both how a city works and a strict order,
   * so no two vehicles can ever be waiting for each other.
   */
  readonly priority: number;
  /**
   * Metres of the lane that are on the district's streets, when it runs on
   * past the edge to wrap out of sight (`TRAFFIC.runOutM`). Left out, the
   * whole lane is street.
   */
  readonly streetM?: number;
}

/**
 * One lane. `priority` defaults to the lane's own length, which makes the
 * long streets the main roads without anybody having to list them.
 */
export function trafficLane(
  id: string,
  from: { readonly x: number; readonly z: number },
  to: { readonly x: number; readonly z: number },
  priority?: number,
): TrafficLane {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  return {
    id,
    fromX: from.x,
    fromZ: from.z,
    toX: to.x,
    toZ: to.z,
    length,
    priority: priority ?? Math.round(length),
  };
}

export interface TrafficVehicle {
  readonly id: number;
  readonly laneId: string;
  /** Where its centre is along the lane, in metres from the lane's start. */
  readonly alongM: number;
  readonly speedMps: number;
  readonly kindId: VehicleKindId;
  readonly colour: string;
  /** Seconds it must stay put after stopping for a raccoon. */
  readonly holdSeconds: number;
  /** How long a character has held it up, and whether it has used the horn. */
  readonly wait?: YieldWait;
}

export interface TrafficState {
  readonly rng: RngState;
  readonly vehicles: readonly TrafficVehicle[];
  readonly nextId: number;
  /** Ids of the vehicles that sounded their horn at a character on this step. */
  readonly honks?: readonly number[];
}

/** Someone the traffic must not hit, in the same metres as the lanes. */
export interface Walker {
  readonly x: number;
  readonly z: number;
  /** Set for someone keeping a lane of their own: see `CorridorCharacter`. */
  readonly facing?: number;
}

/**
 * What a traffic state carries: the cars by default, or another fleet on
 * lanes of its own — the bicycles (`CYCLING`) — under the same rules.
 */
export interface TrafficFleet {
  readonly mix: readonly VehicleKind[];
  /** At the busiest hour, on the district's own streets. */
  readonly maxVehicles: number;
  /** The street's limit for this fleet. */
  readonly speedKph: number;
}

const CARS: TrafficFleet = {
  mix: TRAFFIC_MIX,
  maxVehicles: TRAFFIC.maxVehicles,
  speedKph: TRAFFIC.streetSpeedKph,
};

export interface TrafficStep {
  /** Sim hour, 0 to 24. Decides how many vehicles are out. */
  readonly hour: number;
  readonly walkers?: readonly Walker[];
  /**
   * Sim seconds on the street's clock, which runs the traffic lights
   * (`signals.ts`). Left out, the junctions have no lights and the lesser
   * street gives way, as before.
   */
  readonly clockSeconds?: number;
  /** Which fleet this state is. Left out, the cars. */
  readonly fleet?: TrafficFleet;
  /**
   * The road network's signalled junctions. Left out, every crossing of
   * two streets has lights; given, only these do, under their own ids.
   */
  readonly signals?: readonly SignalNode[];
}

export function createTraffic(seed: string | number): TrafficState {
  const start = typeof seed === 'number' ? seed : seedFromString(seed);
  return { rng: createRng(start), vehicles: [], nextId: 1 };
}

/**
 * Lane metres in all over lane metres on the street: how much bigger the
 * fleet must be for the street to carry the hour's number when the lanes
 * run on past the edge.
 */
function runOutScale(lanes: readonly TrafficLane[] | undefined): number {
  if (lanes === undefined) return 1;
  let all = 0;
  let street = 0;
  for (const lane of lanes) {
    all += lane.length;
    street += Math.min(lane.length, lane.streetM ?? lane.length);
  }
  return street > 0 ? all / street : 1;
}

/**
 * How many vehicles belong on the road at this hour: `TRAFFIC.maxVehicles`
 * at the busiest on the district's own streets, and as many again on the
 * lanes' run-out past the edge as keeps that density.
 */
export function targetVehicleCount(
  hour: number,
  lanes?: readonly TrafficLane[],
  fleet: TrafficFleet = CARS,
): number {
  return Math.round(fleet.maxVehicles * trafficDensityAt(hour) * runOutScale(lanes));
}

/** The most vehicles these lanes ever carry, for sizing what draws them. */
export function trafficCapacity(lanes: readonly TrafficLane[], fleet: TrafficFleet = CARS): number {
  return Math.ceil(fleet.maxVehicles * runOutScale(drivableLanes(lanes)));
}

/** Lanes long enough to carry traffic. A yard is not a road. */
const drivableCache = new WeakMap<readonly TrafficLane[], readonly TrafficLane[]>();

export function drivableLanes(lanes: readonly TrafficLane[]): readonly TrafficLane[] {
  /* The same list back for the same lanes, so what is worked out from it
     (crossings, junctions) is worked out once. */
  const cached = drivableCache.get(lanes);
  if (cached !== undefined) return cached;
  const drivable = lanes.filter((lane) => lane.length >= TRAFFIC.minStreetLengthM);
  drivableCache.set(lanes, drivable);
  return drivable;
}

function kph(value: number): number {
  return value / 3.6;
}

/** The distance from `behind` forward to `ahead`, around a ring. */
function ringGap(behind: number, ahead: number, length: number): number {
  if (length <= 0) return 0;
  const raw = ahead - behind;
  return raw >= 0 ? raw : raw + length;
}

/** Lanes by id, kept per list: asked for every vehicle, every step. */
const laneById = new WeakMap<readonly TrafficLane[], ReadonlyMap<string, TrafficLane>>();

function laneOf(lanes: readonly TrafficLane[], id: string): TrafficLane | undefined {
  let known = laneById.get(lanes);
  if (known === undefined) {
    const built = new Map<string, TrafficLane>();
    /* The first of an id wins. */
    for (const lane of lanes) if (!built.has(lane.id)) built.set(lane.id, lane);
    known = built;
    laneById.set(lanes, known);
  }
  return known.get(id);
}

/** Picks a kind by weight, deterministically; a fleet of unweighted kinds picks evenly. */
function pickKind(
  rng: RngState,
  mix: readonly VehicleKind[],
): { readonly rng: RngState; readonly kind: VehicleKind } {
  const total = mix.reduce((sum, kind) => sum + kind.trafficWeight, 0);
  const weight = (kind: VehicleKind): number => (total > 0 ? kind.trafficWeight : 1);
  const roll = nextRandom(rng);
  let ticket = roll.value * (total > 0 ? total : mix.length);
  for (const kind of mix) {
    ticket -= weight(kind);
    if (ticket <= 0) return { rng: roll.state, kind };
  }
  const last = mix.at(-1);
  if (last === undefined) throw new Error('No vehicle kinds are in the traffic mix.');
  return { rng: roll.state, kind: last };
}

function pickColour(
  rng: RngState,
  kind: VehicleKind,
): { readonly rng: RngState; readonly colour: string } {
  const roll = nextInt(rng, kind.colours.length);
  return { rng: roll.state, colour: kind.colours[roll.value] ?? '#d9cdbc' };
}

/**
 * Whether a vehicle of this length fits at `alongM` on this lane.
 *
 * Two checks, because a street is not the only thing a street meets: the
 * gap along this lane, and the plain distance to everything else on the
 * road, which is what stops a new vehicle appearing in the middle of a
 * crossroads on top of one that is already in it.
 */
function roomAt(
  state: TrafficState,
  lanes: readonly TrafficLane[],
  lane: TrafficLane,
  alongM: number,
  kind: VehicleKind,
  walkers: readonly Walker[],
): boolean {
  const lengthM = kind.length;
  const here = vehiclePose(lane, { ...PLACEHOLDER, alongM });
  /* Never on top of somebody, nor so near that it could not stop for them. */
  const arriving = { ...PLACEHOLDER, alongM, speedMps: kph(TRAFFIC.streetSpeedKph) };
  if (Number.isFinite(walkerGap(lane, arriving, kind, walkers))) return false;
  for (const other of state.vehicles) {
    const otherKind = vehicleKind(other.kindId);
    if (other.laneId === lane.id) {
      const needed = (lengthM + otherKind.length) / 2 + TRAFFIC.reentryGapM;
      const ahead = ringGap(alongM, other.alongM, lane.length);
      const behind = lane.length - ahead;
      if (Math.min(ahead, behind) < needed) return false;
      continue;
    }
    const otherLane = laneOf(lanes, other.laneId);
    if (otherLane === undefined) continue;
    const there = vehiclePose(otherLane, other);
    const clear = (lengthM + otherKind.length) / 2 + TRAFFIC.stopGapM;
    if (Math.hypot(here.x - there.x, here.z - there.z) < clear) return false;
  }
  return true;
}

/** A vehicle shaped hole, for asking where a point on a lane would be. */
const PLACEHOLDER: TrafficVehicle = {
  id: 0,
  laneId: '',
  alongM: 0,
  speedMps: 0,
  kindId: 'compact',
  colour: '#000000',
  holdSeconds: 0,
};

/**
 * Put one vehicle on the road, at a given point along a lane.
 *
 * Returns the state unchanged — but with the generator advanced — when there
 * is no room: a vehicle is never squeezed in on top of another, and the
 * roll is still spent so that the sequence stays the same either way.
 */
function addVehicle(
  state: TrafficState,
  lanes: readonly TrafficLane[],
  alongFraction: number | null,
  fleet: TrafficFleet,
  walkers: readonly Walker[],
): TrafficState {
  if (lanes.length === 0) return state;
  const laneRoll = nextInt(state.rng, lanes.length);
  const lane = lanes[laneRoll.value];
  const kindRoll = pickKind(laneRoll.state, fleet.mix);
  const colourRoll = pickColour(kindRoll.rng, kindRoll.kind);
  const placeRoll = alongFraction === null ? nextRandom(colourRoll.rng) : null;
  const rng = placeRoll === null ? colourRoll.rng : placeRoll.state;
  if (lane === undefined) return { ...state, rng };
  const fraction = alongFraction ?? placeRoll?.value ?? 0;
  const alongM = fraction * lane.length;
  if (!roomAt(state, lanes, lane, alongM, kindRoll.kind, walkers)) return { ...state, rng };
  const vehicle: TrafficVehicle = {
    id: state.nextId,
    laneId: lane.id,
    alongM,
    speedMps: kph(Math.min(kindRoll.kind.topSpeedKph, fleet.speedKph)) * 0.6,
    kindId: kindRoll.kind.id,
    colour: colourRoll.colour,
    holdSeconds: 0,
  };
  return { rng, vehicles: [...state.vehicles, vehicle], nextId: state.nextId + 1 };
}

/**
 * Fill the road for an hour, in one go.
 *
 * Called once when a street comes into view, so the player does not watch
 * the traffic trickle on from one end. Positions are spread along the lanes
 * from the seeded generator, which is what makes a street that was already
 * busy when you walked out of the door.
 */
export function seedTraffic(
  state: TrafficState,
  lanes: readonly TrafficLane[],
  hour: number,
  fleet: TrafficFleet = CARS,
  walkers: readonly Walker[] = [],
): TrafficState {
  const drivable = drivableLanes(lanes);
  const want = targetVehicleCount(hour, drivable, fleet);
  let next = state;
  /* Twice the attempts, because a roll that lands nose to tail is skipped. */
  for (let attempt = 0; attempt < want * 2 && next.vehicles.length < want; attempt += 1) {
    next = addVehicle(next, drivable, null, fleet, walkers);
  }
  return next;
}

/**
 * Whether this vehicle is one of the impatient few who creep up on somebody
 * crossing (`TRAFFIC.nudge`): fixed by its id, so a driver keeps their temper.
 */
export function isNudger(id: number): boolean {
  return nextRandom(createRng(seedFromString(`nudge:${String(id)}`))).value < TRAFFIC.nudge.share;
}

/** How fast this vehicle wants to go, given what is in front of it. */
function desiredSpeed(gapM: number, maxMps: number): number {
  if (gapM <= TRAFFIC.stopGapM) return 0;
  if (gapM >= TRAFFIC.slowGapM) return maxMps;
  const room = (gapM - TRAFFIC.stopGapM) / (TRAFFIC.slowGapM - TRAFFIC.stopGapM);
  return Math.max(TRAFFIC.creepMps, maxMps * room);
}

/**
 * The gap to the nearest character in this vehicle's forward corridor, or
 * Infinity (`yield.ts`): read off its pose, not its lane, so a character
 * anywhere in front of it counts, whichever lane it stands in.
 */
function walkerGap(
  lane: TrafficLane,
  vehicle: TrafficVehicle,
  kind: VehicleKind,
  walkers: readonly Walker[],
): number {
  if (walkers.length === 0 || lane.length <= 0) return Number.POSITIVE_INFINITY;
  const pose = vehiclePose(lane, vehicle);
  return corridorGap(
    {
      x: pose.x,
      z: pose.z,
      facing: pose.facing,
      length: kind.length,
      width: kind.width,
      speedMps: vehicle.speedMps,
    },
    walkers,
  );
}

/** Everybody on foot, their places read once a step instead of once for every vehicle. */
interface Feet {
  readonly walkers: readonly Walker[];
  readonly x: Float64Array;
  readonly z: Float64Array;
}

function feetOf(walkers: readonly Walker[]): Feet {
  const x = new Float64Array(walkers.length);
  const z = new Float64Array(walkers.length);
  walkers.forEach((walker, i) => {
    x[i] = walker.x;
    z[i] = walker.z;
  });
  return { walkers, x, z };
}

/** `walkerGap`, asking only about whoever is near enough to be in the way. */
function feetGap(
  lane: TrafficLane,
  vehicle: TrafficVehicle,
  kind: VehicleKind,
  feet: Feet,
): number {
  const { x, z } = vehiclePose(lane, vehicle);
  const { length, width } = kind;
  const span = corridorSpan({ x, z, facing: 0, length, width, speedMps: vehicle.speedMps });
  const near: Walker[] = [];
  for (let i = 0; i < feet.walkers.length; i += 1) {
    if (Math.abs((feet.x[i] ?? 0) - x) > span || Math.abs((feet.z[i] ?? 0) - z) > span) continue;
    const walker = feet.walkers[i];
    if (walker !== undefined) near.push(walker);
  }
  return walkerGap(lane, vehicle, kind, near);
}

/**
 * The road without the vehicles that were put down on somebody: a street
 * fills before the people standing in it are known, so this is asked once,
 * when they are. The step then brings the number back from the lanes' ends.
 */
export function clearOfFeet(
  state: TrafficState,
  lanes: readonly TrafficLane[],
  walkers: readonly Walker[],
): TrafficState {
  const vehicles = state.vehicles.filter((vehicle) => {
    const lane = laneOf(lanes, vehicle.laneId);
    if (lane === undefined) return true;
    return walkerGap(lane, vehicle, vehicleKind(vehicle.kindId), walkers) > 0;
  });
  return vehicles.length === state.vehicles.length ? state : { ...state, vehicles };
}

/** Where two lanes cross, as a distance along each of them. */
interface LaneCrossing {
  readonly alongM: number;
  readonly otherLaneId: string;
  readonly otherAlongM: number;
  /** True when the other lane goes first at this crossing. */
  readonly giveWay: boolean;
}

/** Which of two lanes goes first. A strict order, so no pair can deadlock. */
function yieldsTo(lane: TrafficLane, other: TrafficLane): boolean {
  if (other.priority !== lane.priority) return other.priority > lane.priority;
  return other.id < lane.id;
}

/**
 * Every crossing on every lane, worked out from the lanes themselves.
 *
 * Two straight lines either cross once or not at all. Kept per lane list:
 * a district's lanes do not change while it is on screen, and the step
 * asks sixty times a second.
 */
const crossingCache = new WeakMap<
  readonly TrafficLane[],
  ReadonlyMap<string, readonly LaneCrossing[]>
>();

function laneCrossings(
  lanes: readonly TrafficLane[],
): ReadonlyMap<string, readonly LaneCrossing[]> {
  const cached = crossingCache.get(lanes);
  if (cached !== undefined) return cached;
  const found = new Map<string, LaneCrossing[]>();
  for (const lane of lanes) {
    const ax = lane.toX - lane.fromX;
    const az = lane.toZ - lane.fromZ;
    for (const other of lanes) {
      if (other.id === lane.id) continue;
      const bx = other.toX - other.fromX;
      const bz = other.toZ - other.fromZ;
      const denominator = ax * bz - az * bx;
      /* Parallel lanes — the two sides of one street — never cross. */
      if (Math.abs(denominator) < 1e-6) continue;
      const dx = other.fromX - lane.fromX;
      const dz = other.fromZ - lane.fromZ;
      const t = (dx * bz - dz * bx) / denominator;
      const u = (dx * az - dz * ax) / denominator;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const list = found.get(lane.id) ?? [];
      list.push({
        alongM: t * lane.length,
        otherLaneId: other.id,
        otherAlongM: u * other.length,
        giveWay: yieldsTo(lane, other),
      });
      found.set(lane.id, list);
    }
  }
  crossingCache.set(lanes, found);
  return found;
}

/** The vehicle ahead in the same lane: how far, and how fast it is going. */
interface Leader {
  readonly gapM: number;
  readonly speedMps: number;
}

/** The lights a step runs: the junctions by lane, and the clock. */
interface SignalState {
  readonly clockSeconds: number;
  readonly byLane: ReadonlyMap<
    string,
    readonly { readonly junction: TrafficJunction; readonly approach: JunctionApproach }[]
  >;
}

const approachCache = new WeakMap<readonly TrafficJunction[], SignalState['byLane']>();

function signalState(
  lanes: readonly TrafficLane[],
  clockSeconds: number | undefined,
  signals: readonly SignalNode[] | undefined,
): SignalState | null {
  if (clockSeconds === undefined) return null;
  const junctions = trafficJunctions(lanes, signals);
  let byLane = approachCache.get(junctions);
  if (byLane === undefined) {
    const built = new Map<string, { junction: TrafficJunction; approach: JunctionApproach }[]>();
    for (const junction of junctions) {
      for (const approach of junction.approaches) {
        const list = built.get(approach.laneId) ?? [];
        list.push({ junction, approach });
        built.set(approach.laneId, list);
      }
    }
    byLane = built;
    approachCache.set(junctions, byLane);
  }
  return { clockSeconds, byLane };
}

/**
 * The gap to a stop line this vehicle must stop at, or Infinity.
 *
 * Red stops it at the line. Amber stops it only if it can stop in the room
 * it has; a vehicle too close to stop goes through, which is what amber is
 * for. A vehicle whose nose is already over the line is in the box and
 * clears it whatever the light does.
 */
function signalGap(
  lane: TrafficLane,
  vehicle: TrafficVehicle,
  kind: VehicleKind,
  approach: JunctionApproach,
  junction: TrafficJunction,
  clockSeconds: number,
  leader: Leader,
): number {
  const nose = (vehicle.alongM + kind.length / 2) % lane.length;
  const box = ringGap(approach.stopAlongM, approach.clearAlongM, lane.length);
  const past = ringGap(approach.stopAlongM, nose, lane.length);
  if (past < box) {
    /* A slow nose just over the line on a light that is not green is still
       short of the other street's lanes: it stays there. Only a vehicle
       moving at speed, or properly in the box, carries on and clears it. */
    const holding =
      past < stopLineSlackM() &&
      vehicle.speedMps < TRAFFIC_SIGNALS.amberGoMps &&
      signalAspect(junction, approach.axis, clockSeconds) !== 'green';
    return holding ? 0 : Number.POSITIVE_INFINITY;
  }
  const toLine = ringGap(nose, approach.stopAlongM, lane.length);
  if (toLine > TRAFFIC.junctionLookAheadM) return Number.POSITIVE_INFINITY;
  /* Never into the box without room on the far side: a queue that reaches
     back to the junction holds this vehicle at the line, green or not, so
     it is never left standing across the other street's way. */
  const roomNeeded = toLine + box + kind.length + TRAFFIC.stopGapM;
  if (leader.gapM < roomNeeded && leader.speedMps < TRAFFIC_SIGNALS.queueMps) {
    return toLine + TRAFFIC.stopGapM;
  }
  const aspect = signalAspect(junction, approach.axis, clockSeconds);
  if (aspect === 'green') return Number.POSITIVE_INFINITY;
  if (aspect === 'amber') {
    /* Through on amber only at speed and too close to stop. Something
       creeping up to the line stays behind it: crawling across a box that
       is about to belong to the other street is how junctions jam. */
    const stopping = (vehicle.speedMps * vehicle.speedMps) / (2 * TRAFFIC.brakeMps2);
    if (vehicle.speedMps >= TRAFFIC_SIGNALS.amberGoMps && toLine < stopping) {
      return Number.POSITIVE_INFINITY;
    }
  }
  /* The gap rule stops a vehicle `stopGapM` short of what is ahead: put the
     line that far on, so the nose stops on it. */
  return toLine + TRAFFIC.stopGapM;
}

/**
 * The gap to the stop line of an occupied crossing, or to a vehicle stalled
 * in this vehicle’s own path.
 *
 * Three rules, and between them nothing drives through anything:
 *
 * 1. **Committed means committed.** A vehicle whose body is in the crossing
 *    box already drives on and clears it. It yields to nobody, which is what
 *    stops two vehicles waiting for each other inside a junction.
 * 2. **The stop line.** A vehicle that is *not* committed, on the lesser
 *    street, stops short of the crossing while anybody on the greater one is
 *    close to it, approaching or just through. Which street is the greater
 *    one is fixed by `priority`, not by who happens to be nearer: a rule
 *    that changes while two vehicles are closing makes both brake too late.
 * 3. **A body in the way.** A vehicle that is not committed also treats
 *    anything in its own corridor ahead as an obstacle, whatever lane that
 *    thing is on and whatever the priorities are. This is the one that
 *    catches the case the stop line cannot: somebody already in the box when
 *    the greater street's vehicle arrives.
 */
function junctionGap(
  lane: TrafficLane,
  vehicle: TrafficVehicle,
  kind: VehicleKind,
  others: readonly {
    readonly vehicle: TrafficVehicle;
    readonly pose: VehiclePose;
    readonly lane: TrafficLane;
    readonly halfLength: number;
    /** Half its longest side: how far it reaches from its middle, whichever way it points. */
    readonly halfReach: number;
  }[],
  crossings: ReadonlyMap<string, readonly LaneCrossing[]>,
  lights: SignalState | null,
  leader: Leader,
): number {
  if (lane.length <= 0) return Number.POSITIVE_INFINITY;
  const dirX = (lane.toX - lane.fromX) / lane.length;
  const dirZ = (lane.toZ - lane.fromZ) / lane.length;
  let nearest = Number.POSITIVE_INFINITY;
  const mine = crossings.get(lane.id) ?? [];

  /* In a box now: nose in it, or tail still in it. Carry on and clear. */
  const reach = kind.length / 2 + 0.6;
  const committed = mine.some(
    (crossing) =>
      ringGap(vehicle.alongM, crossing.alongM, lane.length) < reach ||
      ringGap(crossing.alongM, vehicle.alongM, lane.length) < reach,
  );
  if (committed) return Number.POSITIVE_INFINITY;

  const approaches = lights?.byLane.get(lane.id) ?? [];
  for (const { junction, approach } of approaches) {
    if (lights === null) break;
    const toLine = signalGap(lane, vehicle, kind, approach, junction, lights.clockSeconds, leader);
    nearest = Math.min(nearest, toLine);
  }

  for (const crossing of mine) {
    if (!crossing.giveWay) continue;
    /* A crossing inside a junction with lights is the lights' business. */
    if (
      approaches.some(
        ({ approach }) =>
          crossing.alongM >= approach.stopAlongM && crossing.alongM <= approach.clearAlongM,
      )
    ) {
      continue;
    }
    const toLine = ringGap(vehicle.alongM, crossing.alongM, lane.length) - kind.length / 2;
    if (toLine < 0 || toLine > TRAFFIC.junctionLookAheadM) continue;
    const busy = others.some((other) => {
      if (other.vehicle.laneId !== crossing.otherLaneId) return false;
      const length = other.lane.length;
      const coming = ringGap(other.vehicle.alongM, crossing.otherAlongM, length);
      const gone = ringGap(crossing.otherAlongM, other.vehicle.alongM, length);
      return coming < TRAFFIC.junctionGuardM || gone < TRAFFIC.junctionClearM;
    });
    if (busy) nearest = Math.min(nearest, toLine);
  }

  const halfWidth = kind.width / 2;
  for (const other of others) {
    if (other.vehicle.laneId === vehicle.laneId) continue;
    const dx = other.pose.x - lane.fromX;
    const dz = other.pose.z - lane.fromZ;
    const along = dx * dirX + dz * dirZ;
    const lateral = Math.abs(dx * -dirZ + dz * dirX);
    if (lateral > halfWidth + other.halfReach) continue;
    const ahead = ringGap(vehicle.alongM, along, lane.length) - kind.length / 2 - other.halfLength;
    if (ahead < 0 || ahead > TRAFFIC.junctionLookAheadM) continue;
    nearest = Math.min(nearest, ahead);
  }

  return nearest;
}

/**
 * One step of the whole street.
 *
 * Every vehicle's new speed is worked out from the state as it was at the
 * start of the step, so the order of the array cannot change the outcome —
 * which is what makes a replay from the same seed identical rather than
 * merely similar.
 */
export function stepTraffic(
  state: TrafficState,
  lanes: readonly TrafficLane[],
  elapsedSeconds: number,
  step: TrafficStep,
): TrafficState {
  const drivable = drivableLanes(lanes);
  const dt = Math.min(Math.max(0, elapsedSeconds), 0.25);
  const walkers = step.walkers ?? [];
  const fleet = step.fleet ?? CARS;

  let population = state;
  const want = targetVehicleCount(step.hour, drivable, fleet);
  if (population.vehicles.length < want) {
    population = addVehicle(population, drivable, 0, fleet, walkers);
  } else if (population.vehicles.length > want) {
    /* The one nearest the end of its lane leaves first: it is on its way out. */
    let furthest = 0;
    let bestFraction = -1;
    population.vehicles.forEach((vehicle, index) => {
      const lane = laneOf(drivable, vehicle.laneId);
      const fraction = lane === undefined ? 2 : vehicle.alongM / Math.max(1, lane.length);
      if (fraction > bestFraction) {
        bestFraction = fraction;
        furthest = index;
      }
    });
    population = {
      ...population,
      vehicles: population.vehicles.filter((_, index) => index !== furthest),
    };
  }

  if (dt === 0) return { ...population, honks: [] };

  const before = population.vehicles;
  const crossings = laneCrossings(drivable);
  const lights = signalState(drivable, step.clockSeconds, step.signals);
  /* Where everyone is, once, so the junction check is not a nested search. */
  const poses = before.flatMap((vehicle) => {
    const lane = laneOf(drivable, vehicle.laneId);
    if (lane === undefined) return [];
    const { length, width } = vehicleKind(vehicle.kindId);
    const pose = vehiclePose(lane, vehicle);
    return [
      { vehicle, pose, lane, halfLength: length / 2, halfReach: Math.max(width, length) / 2 },
    ];
  });
  const feet = feetOf(walkers);
  const honks: number[] = [];
  const moved = before.map((vehicle): TrafficVehicle => {
    const lane = laneOf(drivable, vehicle.laneId);
    if (lane === undefined || lane.length <= 0) return vehicle;
    const kind = vehicleKind(vehicle.kindId);
    const maxMps = kph(Math.min(kind.topSpeedKph, fleet.speedKph));

    let leaderGap = Number.POSITIVE_INFINITY;
    let leaderSpeed = Number.POSITIVE_INFINITY;
    for (const other of before) {
      if (other.id === vehicle.id || other.laneId !== vehicle.laneId) continue;
      const otherKind = vehicleKind(other.kindId);
      const gap =
        ringGap(vehicle.alongM, other.alongM, lane.length) - (kind.length + otherKind.length) / 2;
      if (gap < leaderGap) {
        leaderGap = gap;
        leaderSpeed = other.speedMps;
      }
    }

    const toWalker = feetGap(lane, vehicle, kind, feet);
    const toJunction = junctionGap(lane, vehicle, kind, poses, crossings, lights, {
      gapM: leaderGap,
      speedMps: leaderSpeed,
    });
    const gap = Math.min(leaderGap, toWalker, toJunction);
    /* The impatient few creep on to a hand's width once they have waited (`TRAFFIC.nudge`). */
    const nudging =
      isNudger(vehicle.id) &&
      (vehicle.wait?.blockedSeconds ?? 0) >= TRAFFIC.nudge.afterSeconds &&
      toWalker < Math.min(leaderGap, toJunction);
    const walkerStop = nudging ? TRAFFIC.nudge.gapM : TRAFFIC.stopGapM;
    const blockedByWalker = toWalker <= walkerStop + 0.05;
    const hold = blockedByWalker
      ? TRAFFIC.walkerHoldSeconds
      : Math.max(0, vehicle.holdSeconds - dt);
    /* Held up by somebody, not by the lights: stood, with them just ahead. */
    const heldUp =
      vehicle.speedMps < TRAFFIC.creepMps &&
      toWalker <= TRAFFIC.stopGapM + TRAFFIC.yieldCorridor.hornWithinM &&
      toWalker <= toJunction;
    const waited = stepYieldWait(vehicle.wait ?? NOT_WAITING, heldUp, dt);
    if (waited.horn) honks.push(vehicle.id);
    /* For a character, brake on a curve that always stops short of them. */
    const wanted =
      hold > 0 && blockedByWalker
        ? 0
        : nudging
          ? Math.min(
              TRAFFIC.nudge.creepMps,
              desiredSpeed(Math.min(leaderGap, toJunction), maxMps),
              speedForGap(toWalker, walkerStop, TRAFFIC.brakeMps2 * 0.8),
            )
          : Math.min(
              desiredSpeed(gap, maxMps),
              speedForGap(toWalker, TRAFFIC.stopGapM, TRAFFIC.brakeMps2 * 0.8),
            );

    const limit = wanted > vehicle.speedMps ? TRAFFIC.accelMps2 : TRAFFIC.brakeMps2;
    const change = Math.max(-limit * dt, Math.min(limit * dt, wanted - vehicle.speedMps));
    const speedMps = Math.max(0, vehicle.speedMps + change);

    /* Never move further than the gap allows: braking is not a licence. */
    const room = Math.min(
      Math.min(leaderGap, toJunction) - TRAFFIC.stopGapM,
      toWalker - walkerStop,
    );
    const travel = Math.max(0, Math.min(speedMps * dt, Math.max(0, room)));
    const alongM = (vehicle.alongM + travel) % lane.length;
    return { ...vehicle, alongM, speedMps, holdSeconds: hold, wait: waited.wait };
  });

  return { ...population, vehicles: moved, honks };
}

export interface VehiclePose {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, the angle `MoverState.facing` carries: 0 is +Z. */
  readonly facing: number;
}

/** Where a vehicle is, in the district's metres, and which way it points. */
export function vehiclePose(lane: TrafficLane, vehicle: TrafficVehicle): VehiclePose {
  if (lane.length <= 0) return { x: lane.fromX, z: lane.fromZ, facing: 0 };
  const t = vehicle.alongM / lane.length;
  const dirX = (lane.toX - lane.fromX) / lane.length;
  const dirZ = (lane.toZ - lane.fromZ) / lane.length;
  return {
    x: lane.fromX + (lane.toX - lane.fromX) * t,
    z: lane.fromZ + (lane.toZ - lane.fromZ) * t,
    facing: Math.atan2(dirX, dirZ),
  };
}

/**
 * The smallest nose-to-tail gap on the road, for a test or a read-out.
 *
 * A negative number would mean two vehicles overlapping, which is the one
 * thing this module may never produce.
 */
export function tightestGap(state: TrafficState, lanes: readonly TrafficLane[]): number {
  let tightest = Number.POSITIVE_INFINITY;
  for (const lane of lanes) {
    const onLane = state.vehicles.filter((vehicle) => vehicle.laneId === lane.id);
    for (const vehicle of onLane) {
      const kind = vehicleKind(vehicle.kindId);
      for (const other of onLane) {
        if (other.id === vehicle.id) continue;
        const otherKind = vehicleKind(other.kindId);
        const gap =
          ringGap(vehicle.alongM, other.alongM, lane.length) - (kind.length + otherKind.length) / 2;
        tightest = Math.min(tightest, gap);
      }
    }
  }
  return tightest;
}

/**
 * The closest two vehicles are, centre to centre, anywhere on the road.
 *
 * The ring gap covers one lane. This covers the crossroads, where two
 * vehicles on different lanes could otherwise occupy the same metre, and it
 * is the number the junction test watches.
 */
export function tightestVehicleDistance(
  state: TrafficState,
  lanes: readonly TrafficLane[],
): number {
  const poses = state.vehicles.flatMap((vehicle) => {
    const lane = laneOf(lanes, vehicle.laneId);
    return lane === undefined ? [] : [vehiclePose(lane, vehicle)];
  });
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < poses.length; i += 1) {
    for (let j = i + 1; j < poses.length; j += 1) {
      const a = poses[i];
      const b = poses[j];
      if (a === undefined || b === undefined) continue;
      nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.z - b.z));
    }
  }
  return nearest;
}

/** How close any vehicle has come to a raccoon. Centre to centre, in metres. */
export function nearestWalkerDistance(
  state: TrafficState,
  lanes: readonly TrafficLane[],
  walkers: readonly Walker[],
): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (const vehicle of state.vehicles) {
    const lane = laneOf(lanes, vehicle.laneId);
    if (lane === undefined) continue;
    const pose = vehiclePose(lane, vehicle);
    for (const walker of walkers) {
      nearest = Math.min(nearest, Math.hypot(pose.x - walker.x, pose.z - walker.z));
    }
  }
  return nearest;
}
