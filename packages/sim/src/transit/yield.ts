/**
 * No vehicle ever passes through a character (DECISIONS 92611891).
 *
 * Every vehicle, traffic or driven, keeps a corridor ahead of it clear: its
 * own width plus a margin either side, from its nose out to a distance that
 * grows with its speed. A character in that corridor (the player, another
 * player, the crowd, a staged actor) is a gap the vehicle must stop short
 * of; the caller brakes for it on a believable curve and never moves further
 * than the gap allows. Stood there long enough, the character gets the horn,
 * once, and then the vehicle waits until the corridor is clear.
 *
 * Pure: poses and characters in, a distance and a waiting state out. No
 * clock and no randomness, so the server, the client and the tests agree.
 */

import { TRAFFIC } from '@roomate/content';
import { circleHitsBounds, type Bounds, type Obstacles } from '../world/collision.js';

export interface CorridorVehicle {
  readonly x: number;
  readonly z: number;
  /** Radians about Y; 0 points along +Z. */
  readonly facing: number;
  readonly length: number;
  readonly width: number;
  /** Metres a second along the nose; negative is reversing. */
  readonly speedMps: number;
}

export interface CorridorCharacter {
  readonly x: number;
  readonly z: number;
  /**
   * Radians about Y, for a character that travels a lane of its own (a
   * raccoon on a bike, a car to a bike). One going the same way or the
   * opposite way, beside the body rather than in front of it, is keeping
   * to its lane and is not in the way.
   */
  readonly facing?: number;
}

/**
 * How far ahead the corridor reaches from the nose, at this speed: the
 * distance it takes to stop from it, plus the road covered while the driver
 * reacts, plus a fixed margin, so a faster vehicle always sees further.
 */
/** Within about fifteen degrees of the same line counts as keeping a lane alongside. */
const PARALLEL_COS = 0.966;

export function corridorReach(speedMps: number): number {
  const c = TRAFFIC.yieldCorridor;
  const speed = Math.abs(speedMps);
  return c.minAheadM + speed * c.aheadSeconds + (speed * speed) / (2 * TRAFFIC.brakeMps2);
}

/** How far along x or z from the vehicle's middle anybody `corridorGap` counts can be. */
export function corridorSpan(vehicle: CorridorVehicle): number {
  const c = TRAFFIC.yieldCorridor;
  return (
    vehicle.length / 2 +
    vehicle.width / 2 +
    c.marginM +
    2 * c.characterRadiusM +
    corridorReach(vehicle.speedMps)
  );
}

/**
 * Metres from the vehicle's nose (its tail, reversing) to the nearest
 * character in its corridor, with the character's own radius taken off;
 * 0 when one is already against the body; Infinity when the way is clear.
 */
export function corridorGap(
  vehicle: CorridorVehicle,
  characters: readonly CorridorCharacter[],
): number {
  const c = TRAFFIC.yieldCorridor;
  const sign = vehicle.speedMps < 0 ? -1 : 1;
  const fx = Math.sin(vehicle.facing) * sign;
  const fz = Math.cos(vehicle.facing) * sign;
  const half = vehicle.width / 2 + c.marginM + c.characterRadiusM;
  const nose = vehicle.length / 2;
  const reach = corridorReach(vehicle.speedMps);
  let nearest = Number.POSITIVE_INFINITY;
  for (const character of characters) {
    const dx = character.x - vehicle.x;
    const dz = character.z - vehicle.z;
    const along = dx * fx + dz * fz;
    const lateral = Math.abs(dx * fz - dz * fx);
    if (lateral > half) continue;
    if (
      character.facing !== undefined &&
      Math.abs(Math.cos(character.facing - vehicle.facing)) > PARALLEL_COS &&
      lateral > vehicle.width / 2 + c.characterRadiusM
    ) {
      continue;
    }
    /* Anyone inside the body's own footprint is gap 0, whichever half. */
    const touching =
      lateral <= vehicle.width / 2 + c.characterRadiusM &&
      Math.abs(along) <= nose + c.characterRadiusM;
    if (touching) {
      nearest = 0;
      continue;
    }
    /* Behind the vehicle's middle is not in its way. */
    if (along < 0) continue;
    /* Beside the body, past the nose line only in the margin: alongside, as
       at a car door or on the kerb, not in the way. Touching it still is. */
    if (along < nose && lateral > vehicle.width / 2 + c.characterRadiusM) continue;
    const ahead = along - nose - c.characterRadiusM;
    if (ahead > reach) continue;
    nearest = Math.min(nearest, Math.max(0, ahead));
  }
  return nearest;
}

/**
 * Metres of clear road from the vehicle's nose (its tail, reversing) to the
 * nearest other vehicle standing across its own width; 0 when one is against
 * it, Infinity when there is none. One alongside is not in the way: a car is
 * parked by driving past the ones beside it.
 */
export function vehicleGap(vehicle: CorridorVehicle, others: readonly Bounds[]): number {
  const sign = vehicle.speedMps < 0 ? -1 : 1;
  const fx = Math.sin(vehicle.facing) * sign;
  const fz = Math.cos(vehicle.facing) * sign;
  const nose = vehicle.length / 2;
  const half = vehicle.width / 2;
  let nearest = Number.POSITIVE_INFINITY;
  for (const box of others) {
    const dx = (box.minX + box.maxX) / 2 - vehicle.x;
    const dz = (box.minZ + box.maxZ) / 2 - vehicle.z;
    const wide = (box.maxX - box.minX) / 2;
    const deep = (box.maxZ - box.minZ) / 2;
    const lateral = Math.abs(dx * fz - dz * fx) - (wide * Math.abs(fz) + deep * Math.abs(fx));
    if (lateral > half) continue;
    const along = dx * fx + dz * fz;
    const ahead = along - (wide * Math.abs(fx) + deep * Math.abs(fz)) - nose;
    /* Past the nose already: beside him, or behind. */
    if (ahead < -half || along < 0) continue;
    nearest = Math.min(nearest, Math.max(0, ahead));
  }
  return nearest;
}

/** How long a vehicle has been held by a character, and whether it has sounded off. */
export interface YieldWait {
  readonly blockedSeconds: number;
  readonly honked: boolean;
}

export const NOT_WAITING: YieldWait = { blockedSeconds: 0, honked: false };

/**
 * One step of waiting for a character. `blocked` is whether a character is
 * holding the vehicle (in its corridor, within its stopping gap). The horn
 * is `true` on the one step the wait passes `hornAfterSeconds`; clearing
 * the corridor resets the wait, so the next character gets a fresh one.
 */
export function stepYieldWait(
  wait: YieldWait,
  blocked: boolean,
  seconds: number,
): { readonly wait: YieldWait; readonly horn: boolean } {
  if (!blocked) return { wait: NOT_WAITING, horn: false };
  const blockedSeconds = wait.blockedSeconds + Math.max(0, seconds);
  const due = !wait.honked && blockedSeconds >= TRAFFIC.yieldCorridor.hornAfterSeconds;
  return { wait: { blockedSeconds, honked: wait.honked || due }, horn: due };
}

/**
 * The fastest a vehicle may go with `gapM` of clear road ahead and
 * `stopGapM` to keep: the speed it can still brake from at `brakeMps2`
 * before the gap closes. Braking on this curve is smooth and always in time.
 */
export function speedForGap(gapM: number, stopGapM: number, brakeMps2: number): number {
  const room = gapM - stopGapM;
  if (room <= 0) return 0;
  return Math.sqrt(2 * brakeMps2 * room);
}

/** The parts of a moving vehicle's state `stopShort` reads and writes. */
export interface Travelling {
  readonly x: number;
  readonly z: number;
  readonly speedMps: number;
  readonly coveredM: number;
}

/**
 * A step from `from` to `to`, cut short so the vehicle never closes inside
 * `TRAFFIC.stopGapM` of a character `gapM` ahead of its nose, and never goes
 * faster than it could still brake from. For the driven car, whose stick
 * asks for anything: the driver can lean on the throttle, and it still
 * stops short of a raccoon in the road.
 */
export function stopShort<T extends Travelling>(from: T, to: T, gapM: number): T {
  if (!Number.isFinite(gapM)) return to;
  const allowed = speedForGap(gapM, TRAFFIC.stopGapM, TRAFFIC.brakeMps2);
  const room = Math.max(0, gapM - TRAFFIC.stopGapM);
  const moved = Math.hypot(to.x - from.x, to.z - from.z);
  if (Math.abs(to.speedMps) <= allowed && moved <= room) return to;
  const share = moved > 0 ? Math.min(1, room / moved) : 1;
  return {
    ...to,
    x: from.x + (to.x - from.x) * share,
    z: from.z + (to.z - from.z) * share,
    coveredM: from.coveredM + (to.coveredM - from.coveredM) * share,
    speedMps: Math.sign(to.speedMps) * Math.min(Math.abs(to.speedMps), allowed),
  };
}

/**
 * A vehicle's footprint on the ground as a box a walker cannot enter: the
 * square that holds the body at its heading. Exact on a straight street,
 * a little generous on the diagonal, never too small.
 */
export function footprintBounds(
  x: number,
  z: number,
  facing: number,
  length: number,
  width: number,
): Bounds {
  const sin = Math.abs(Math.sin(facing));
  const cos = Math.abs(Math.cos(facing));
  const halfX = (length * sin + width * cos) / 2;
  const halfZ = (length * cos + width * sin) / 2;
  return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ };
}

/** Clear of the walker by this much, metres, so touching is not overlapping. */
const TOUCH_M = 0.001;

/**
 * The part of a vehicle's box that is clear of a walker leaning on it: the
 * face they overlap least is drawn back to them, so they can step away and
 * no further in. Null when their middle is inside it.
 */
function outsideOf(box: Bounds, x: number, z: number, radius: number): Bounds | null {
  const reach = radius + TOUCH_M;
  const beyond = {
    west: box.minX - x,
    east: x - box.maxX,
    north: box.minZ - z,
    south: z - box.maxZ,
  };
  const most = Math.max(beyond.west, beyond.east, beyond.north, beyond.south);
  if (most <= 0) return null;
  if (most === beyond.west) return { ...box, minX: x + reach };
  if (most === beyond.east) return { ...box, maxX: x - reach };
  if (most === beyond.north) return { ...box, minZ: z + reach };
  return { ...box, maxZ: z - reach };
}

/**
 * The walls a walker at (x, z) steps against, with every vehicle within
 * `nearM` added as one more box. A vehicle the walker is already inside
 * (one that came on to the road where they stood) is left out, so it pushes
 * nobody into a wall and traps nobody: they simply walk out of it. One that
 * only touches them is held at their side (`outsideOf`): left out as well,
 * a car that brushed past was a car they could then walk through.
 */
export function withVehicles(
  obstacles: Obstacles,
  footprints: readonly Bounds[],
  x: number,
  z: number,
  radius: number,
  nearM: number,
): Obstacles {
  let boxes: Bounds[] | null = null;
  for (const box of footprints) {
    if (x < box.minX - nearM || x > box.maxX + nearM) continue;
    if (z < box.minZ - nearM || z > box.maxZ + nearM) continue;
    const solid = circleHitsBounds(x, z, radius, box) ? outsideOf(box, x, z, radius) : box;
    if (solid === null) continue;
    boxes ??= [...obstacles.boxes];
    boxes.push(solid);
  }
  return boxes === null ? obstacles : { ...obstacles, boxes };
}
