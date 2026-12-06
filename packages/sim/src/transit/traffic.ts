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
  TRAFFIC,
  TRAFFIC_MIX,
  trafficDensityAt,
  vehicleKind,
  type VehicleKind,
  type VehicleKindId,
} from '@roomate/content';
import { createRng, nextInt, nextRandom, seedFromString, type RngState } from '../core/rng.js';

/** One direction of one street, as a ring a vehicle runs round. */
export interface TrafficLane {
  readonly id: string;
  readonly fromX: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toZ: number;
  /** Metres from one end to the other. */
  readonly length: number;
}

export function trafficLane(
  id: string,
  from: { readonly x: number; readonly z: number },
  to: { readonly x: number; readonly z: number },
): TrafficLane {
  return {
    id,
    fromX: from.x,
    fromZ: from.z,
    toX: to.x,
    toZ: to.z,
    length: Math.hypot(to.x - from.x, to.z - from.z),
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
}

export interface TrafficState {
  readonly rng: RngState;
  readonly vehicles: readonly TrafficVehicle[];
  readonly nextId: number;
}

/** Someone the traffic must not hit, in the same metres as the lanes. */
export interface Walker {
  readonly x: number;
  readonly z: number;
}

export interface TrafficStep {
  /** Sim hour, 0 to 24. Decides how many vehicles are out. */
  readonly hour: number;
  readonly walkers?: readonly Walker[];
}

export function createTraffic(seed: string | number): TrafficState {
  const start = typeof seed === 'number' ? seed : seedFromString(seed);
  return { rng: createRng(start), vehicles: [], nextId: 1 };
}

/** How many vehicles belong on the road at this hour. */
export function targetVehicleCount(hour: number): number {
  return Math.round(TRAFFIC.maxVehicles * trafficDensityAt(hour));
}

/** Lanes long enough to carry traffic. A yard is not a road. */
export function drivableLanes(lanes: readonly TrafficLane[]): readonly TrafficLane[] {
  return lanes.filter((lane) => lane.length >= TRAFFIC.minStreetLengthM);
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

function laneOf(lanes: readonly TrafficLane[], id: string): TrafficLane | undefined {
  return lanes.find((lane) => lane.id === id);
}

/** Picks a kind by weight, deterministically. */
function pickKind(rng: RngState): { readonly rng: RngState; readonly kind: VehicleKind } {
  const total = TRAFFIC_MIX.reduce((sum, kind) => sum + kind.trafficWeight, 0);
  const roll = nextRandom(rng);
  let ticket = roll.value * total;
  for (const kind of TRAFFIC_MIX) {
    ticket -= kind.trafficWeight;
    if (ticket <= 0) return { rng: roll.state, kind };
  }
  const last = TRAFFIC_MIX.at(-1);
  if (last === undefined) throw new Error('No vehicle kinds are in the traffic mix.');
  return { rng: roll.state, kind: last };
}

function pickColour(rng: RngState, kind: VehicleKind): { readonly rng: RngState; readonly colour: string } {
  const roll = nextInt(rng, kind.colours.length);
  return { rng: roll.state, colour: kind.colours[roll.value] ?? '#d9cdbc' };
}

/** Whether a vehicle of this length fits at `alongM` on this lane. */
function roomAt(
  state: TrafficState,
  lane: TrafficLane,
  alongM: number,
  lengthM: number,
): boolean {
  for (const other of state.vehicles) {
    if (other.laneId !== lane.id) continue;
    const otherLength = vehicleKind(other.kindId).length;
    const needed = (lengthM + otherLength) / 2 + TRAFFIC.reentryGapM;
    const ahead = ringGap(alongM, other.alongM, lane.length);
    const behind = lane.length - ahead;
    if (Math.min(ahead, behind) < needed) return false;
  }
  return true;
}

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
): TrafficState {
  if (lanes.length === 0) return state;
  const laneRoll = nextInt(state.rng, lanes.length);
  const lane = lanes[laneRoll.value];
  const kindRoll = pickKind(laneRoll.state);
  const colourRoll = pickColour(kindRoll.rng, kindRoll.kind);
  const placeRoll = alongFraction === null ? nextRandom(colourRoll.rng) : null;
  const rng = placeRoll === null ? colourRoll.rng : placeRoll.state;
  if (lane === undefined) return { ...state, rng };
  const fraction = alongFraction ?? placeRoll?.value ?? 0;
  const alongM = fraction * lane.length;
  if (!roomAt(state, lane, alongM, kindRoll.kind.length)) return { ...state, rng };
  const vehicle: TrafficVehicle = {
    id: state.nextId,
    laneId: lane.id,
    alongM,
    speedMps: kph(Math.min(kindRoll.kind.topSpeedKph, TRAFFIC.streetSpeedKph)) * 0.6,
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
): TrafficState {
  const drivable = drivableLanes(lanes);
  const want = targetVehicleCount(hour);
  let next = state;
  /* Twice the attempts, because a roll that lands nose to tail is skipped. */
  for (let attempt = 0; attempt < want * 2 && next.vehicles.length < want; attempt += 1) {
    next = addVehicle(next, drivable, null);
  }
  return next;
}

/** How fast this vehicle wants to go, given what is in front of it. */
function desiredSpeed(gapM: number, maxMps: number): number {
  if (gapM <= TRAFFIC.stopGapM) return 0;
  if (gapM >= TRAFFIC.slowGapM) return maxMps;
  const room = (gapM - TRAFFIC.stopGapM) / (TRAFFIC.slowGapM - TRAFFIC.stopGapM);
  return Math.max(TRAFFIC.creepMps, maxMps * room);
}

/** The gap to the nearest raccoon ahead in this lane, or Infinity. */
function walkerGap(
  lane: TrafficLane,
  vehicle: TrafficVehicle,
  kind: VehicleKind,
  walkers: readonly Walker[],
): number {
  if (walkers.length === 0 || lane.length <= 0) return Number.POSITIVE_INFINITY;
  const dirX = (lane.toX - lane.fromX) / lane.length;
  const dirZ = (lane.toZ - lane.fromZ) / lane.length;
  let nearest = Number.POSITIVE_INFINITY;
  for (const walker of walkers) {
    const dx = walker.x - lane.fromX;
    const dz = walker.z - lane.fromZ;
    const along = dx * dirX + dz * dirZ;
    const lateral = Math.abs(dx * -dirZ + dz * dirX);
    if (lateral > TRAFFIC.walkerRadiusM + kind.width / 2) continue;
    const ahead = ringGap(vehicle.alongM, along, lane.length) - kind.length / 2;
    if (ahead < 0 || ahead > TRAFFIC.walkerLookAheadM) continue;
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

  let population = state;
  const want = targetVehicleCount(step.hour);
  if (population.vehicles.length < want) {
    population = addVehicle(population, drivable, 0);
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

  if (dt === 0) return population;

  const before = population.vehicles;
  const moved = before.map((vehicle): TrafficVehicle => {
    const lane = laneOf(drivable, vehicle.laneId);
    if (lane === undefined || lane.length <= 0) return vehicle;
    const kind = vehicleKind(vehicle.kindId);
    const maxMps = kph(Math.min(kind.topSpeedKph, TRAFFIC.streetSpeedKph));

    let leaderGap = Number.POSITIVE_INFINITY;
    for (const other of before) {
      if (other.id === vehicle.id || other.laneId !== vehicle.laneId) continue;
      const otherKind = vehicleKind(other.kindId);
      const gap =
        ringGap(vehicle.alongM, other.alongM, lane.length) -
        (kind.length + otherKind.length) / 2;
      if (gap < leaderGap) leaderGap = gap;
    }

    const toWalker = walkerGap(lane, vehicle, kind, walkers);
    const gap = Math.min(leaderGap, toWalker);
    const blockedByWalker = toWalker <= TRAFFIC.stopGapM;
    const hold = blockedByWalker
      ? TRAFFIC.walkerHoldSeconds
      : Math.max(0, vehicle.holdSeconds - dt);
    const wanted = hold > 0 && blockedByWalker ? 0 : desiredSpeed(gap, maxMps);

    const limit = wanted > vehicle.speedMps ? TRAFFIC.accelMps2 : TRAFFIC.brakeMps2;
    const change = Math.max(-limit * dt, Math.min(limit * dt, wanted - vehicle.speedMps));
    const speedMps = Math.max(0, vehicle.speedMps + change);

    /* Never move further than the gap allows: braking is not a licence. */
    const travel = Math.max(0, Math.min(speedMps * dt, Math.max(0, gap - TRAFFIC.stopGapM)));
    const alongM = (vehicle.alongM + travel) % lane.length;
    return { ...vehicle, alongM, speedMps, holdSeconds: hold };
  });

  return { ...population, vehicles: moved };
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
          ringGap(vehicle.alongM, other.alongM, lane.length) -
          (kind.length + otherKind.length) / 2;
        tightest = Math.min(tightest, gap);
      }
    }
  }
  return tightest;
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
