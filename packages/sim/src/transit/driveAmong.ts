/**
 * A drive with the rest of the street in the way.
 *
 * `stepDriveClear` stops a car at a building. A street has more in it than
 * buildings: traffic, the cars at the kerb, and the kerb itself. Before
 * this, a driven car went through every other vehicle as if it were not
 * there, and took a pavement at fifty. Here the same step is taken among
 * them: another vehicle is as solid as a wall, a kerb scrubs the speed down
 * to a crawl, and a meeting at any pace is a bump and a roll back, never
 * a crash. Nobody and nothing is hurt in this game.
 *
 * Still no physics engine (`CLAUDE.md` §7): circles along the body against
 * boxes on the ground, and one decision a step.
 */

import { DRIVE_FEEL, TRAFFIC, type VehicleKind } from '@roomate/content';
import { circleHitsBounds, type Bounds, type Obstacles } from '../world/collision.js';
import { corridorGap, stopShort, type CorridorCharacter } from './yield.js';
import {
  bumpRadiusOf,
  driveIsClear,
  stepDrive,
  type DriveInput,
  type DriveState,
  type Spot,
} from './driving.js';

/** Everything a driven car can meet. */
export interface DriveWorld {
  /** Buildings and the edge of the district. */
  readonly obstacles: Obstacles;
  /** Every other vehicle's footprint this frame, moving or parked. */
  readonly vehicles: readonly Bounds[];
  /** The carriageways. Null where the place has no kerbs to speak of. */
  readonly roads: readonly Bounds[] | null;
}

export type BumpKind = 'wall' | 'vehicle' | 'kerb';

/** Something the car has just met, for a sound and a wobble. */
export interface Bump {
  readonly what: BumpKind;
  /** How fast it was going when it met it, metres a second. */
  readonly speedMps: number;
}

export interface DriveStep {
  readonly state: DriveState;
  readonly bump: Bump | null;
  /** What it is up against this step, however gently it got there. */
  readonly against: 'wall' | 'vehicle' | null;
}

/**
 * The circles the bodywork meets other vehicles with: one at each end and
 * enough between that nothing a car's width across fits through the gaps.
 */
export function bodyCircles(state: DriveState, kind: VehicleKind): readonly Spot[] {
  const radius = bumpRadiusOf(kind);
  const reach = Math.max(0, kind.length / 2 - radius);
  const count = Math.max(2, Math.ceil((2 * reach) / radius) + 1);
  const sin = Math.sin(state.facing);
  const cos = Math.cos(state.facing);
  const circles: Spot[] = [];
  for (let k = 0; k < count; k += 1) {
    const along = -reach + (2 * reach * k) / (count - 1);
    circles.push({ x: state.x + sin * along, z: state.z + cos * along });
  }
  return circles;
}

function touches(state: DriveState, kind: VehicleKind, box: Bounds): boolean {
  const radius = bumpRadiusOf(kind);
  for (const circle of bodyCircles(state, kind)) {
    if (circleHitsBounds(circle.x, circle.z, radius, box)) return true;
  }
  return false;
}

function awayFrom(box: Bounds, x: number, z: number): number {
  return Math.hypot(x - (box.minX + box.maxX) / 2, z - (box.minZ + box.maxZ) / 2);
}

/** True when a point is on any carriageway. */
export function onRoad(x: number, z: number, roads: readonly Bounds[]): boolean {
  for (const road of roads) {
    if (x >= road.minX && x <= road.maxX && z >= road.minZ && z <= road.maxZ) return true;
  }
  return false;
}

/**
 * What stands in the way of a pose, if anything.
 *
 * A vehicle the car is already touching (one that pulled out onto it, or
 * the neighbour it was parked against) does not trap it: the car may move
 * so long as it moves away from that vehicle, and no further in.
 */
function blockedBy(
  from: DriveState,
  to: DriveState,
  kind: VehicleKind,
  world: DriveWorld,
  near: readonly Bounds[],
): 'wall' | 'vehicle' | null {
  if (!driveIsClear(to, kind, world.obstacles)) return 'wall';
  for (const box of near) {
    if (!touches(to, kind, box)) continue;
    if (!touches(from, kind, box)) return 'vehicle';
    if (awayFrom(box, to.x, to.z) < awayFrom(box, from.x, from.z)) return 'vehicle';
  }
  return null;
}

/** The share of a refused step still tried, nearest first, so a car stops at a thing and not a step short of it. */
const SHORTER = [0.5, 0.25] as const;

/**
 * One step of a drive among walls, vehicles and kerbs.
 *
 * Clear: the step is taken; with its middle off the road the car is slowed
 * toward a crawl, and mounting the kerb at speed is reported as a bump.
 * Not clear: the car gets as near as it can, keeps the wheel the player
 * asked for, and rolls back off a little if it arrived at any pace.
 */
export function stepDriveAmong(
  state: DriveState,
  input: DriveInput,
  kind: VehicleKind,
  seconds: number,
  world: DriveWorld,
): DriveStep {
  if (seconds <= 0) return { state, bump: null, against: null };
  const feel = DRIVE_FEEL;
  const near = world.vehicles.filter(
    (box) =>
      state.x > box.minX - feel.bump.nearM &&
      state.x < box.maxX + feel.bump.nearM &&
      state.z > box.minZ - feel.bump.nearM &&
      state.z < box.maxZ + feel.bump.nearM,
  );
  const next = stepDrive(state, input, kind, seconds);
  const met = blockedBy(state, next, kind, world, near);

  if (met === null) {
    const roads = world.roads;
    if (roads === null || onRoad(next.x, next.z, roads))
      return { state: next, bump: null, against: null };
    const fast = Math.abs(next.speedMps);
    if (fast <= feel.kerb.crawlMps) return { state: next, bump: null, against: null };
    const slowed = Math.max(feel.kerb.crawlMps, fast - feel.kerb.dragMps2 * seconds);
    const mounted = onRoad(state.x, state.z, roads) && fast > feel.kerb.bumpAboveMps;
    return {
      state: { ...next, speedMps: Math.sign(next.speedMps) * slowed },
      bump: mounted ? { what: 'kerb', speedMps: fast } : null,
      against: null,
    };
  }

  const arriving = Math.abs(state.speedMps);
  const hard = arriving >= feel.bump.minMps;
  const after = hard
    ? -Math.sign(state.speedMps) * Math.min(arriving * feel.bump.bounce, feel.bump.bounceMaxMps)
    : 0;
  const bump: Bump | null = hard ? { what: met, speedMps: arriving } : null;
  for (const share of SHORTER) {
    const part: DriveState = {
      ...next,
      x: state.x + (next.x - state.x) * share,
      z: state.z + (next.z - state.z) * share,
      coveredM: state.coveredM + (next.coveredM - state.coveredM) * share,
      speedMps: after,
    };
    if (blockedBy(state, part, kind, world, near) === null)
      return { state: part, bump, against: met };
  }
  const held: DriveState = { ...state, facing: next.facing, steer: next.steer, speedMps: after };
  if (blockedBy(state, held, kind, world, near) === null)
    return { state: held, bump, against: met };
  return { state: { ...state, steer: next.steer, speedMps: after }, bump, against: met };
}

/** Metres from the bodywork to a point beside or in front of it; 0 inside. */
function clearOfBody(state: DriveState, kind: VehicleKind, at: Spot): number {
  const sin = Math.sin(state.facing);
  const cos = Math.cos(state.facing);
  const dx = at.x - state.x;
  const dz = at.z - state.z;
  const along = Math.max(0, Math.abs(dx * sin + dz * cos) - kind.length / 2);
  const across = Math.max(0, Math.abs(dx * cos - dz * sin) - kind.width / 2);
  return Math.hypot(along, across);
}

export interface PeopleStep {
  readonly state: DriveState;
  /** Somebody on foot is what is holding the car. */
  readonly held: boolean;
}

/**
 * The last word on a step: nobody on foot is ever driven through.
 *
 * Two kinds of somebody. One in the road ahead (or behind, reversing) is
 * stopped short of, on the same curve the traffic brakes on (`stopShort`).
 * One standing against the side of the car is not ahead of it: the car may
 * pull away from them or straight past them, and may not swing into them.
 * They used to count as a gap of nothing, so a passer-by leaning on the
 * boot held a parked car at the kerb for good.
 */
export function stepPastPeople(
  from: DriveState,
  to: DriveState,
  kind: VehicleKind,
  people: readonly CorridorCharacter[],
): PeopleStep {
  const sin = Math.sin(from.facing);
  const cos = Math.cos(from.facing);
  const touch = TRAFFIC.yieldCorridor.characterRadiusM;
  const ahead: CorridorCharacter[] = [];
  for (const person of people) {
    const along = (person.x - from.x) * sin + (person.z - from.z) * cos;
    if (Math.abs(along) > kind.length / 2) {
      ahead.push(person);
      continue;
    }
    const near = clearOfBody(to, kind, person);
    if (near < touch && near < clearOfBody(from, kind, person) - 1e-6) {
      return { state: { ...from, steer: to.steer, speedMps: 0 }, held: true };
    }
  }
  const gap = corridorGap(
    {
      x: from.x,
      z: from.z,
      facing: from.facing,
      length: kind.length,
      width: kind.width,
      speedMps: to.speedMps,
    },
    ahead.filter((person) => {
      /* Touching the end the car is moving away from is not in its way. */
      const along = (person.x - from.x) * sin + (person.z - from.z) * cos;
      return along * (to.speedMps < 0 ? -1 : 1) > 0;
    }),
  );
  const state = stopShort(from, to, gap);
  /* It rolls up to the stopping gap and never quite closes it, so held is
     "all but stopped, this near somebody" and not "at the gap": asked that
     way it was never true, and the horn never went. */
  const held =
    gap <= TRAFFIC.stopGapM + TRAFFIC.yieldCorridor.hornWithinM &&
    Math.abs(state.speedMps) <= TRAFFIC.creepMps;
  return { state, held };
}
