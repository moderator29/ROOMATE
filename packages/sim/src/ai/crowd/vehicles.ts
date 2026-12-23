/**
 * Nobody stands inside a vehicle, or walks through the main cast.
 *
 * The traffic stops short of anybody in front of it (`transit/yield.ts`),
 * but the crowd did not know the traffic was there: a walker crossing
 * behind a van that had just stopped, or stepping off the kerb as a car's
 * corner came past, was drawn inside the body. With the busier street of
 * 16 December that was seen in one run in three.
 *
 * So the last word on where a person is drawn: anybody inside a vehicle's
 * footprint, grown by `CROWD.spacing.passingGapMetres / 2`, steps out
 * through the nearest side. The push is folded into the person's stored
 * offset by the caller, so it eases back as the vehicle goes rather than
 * snapping. People at a fixed post (a keeper, somebody seated) are never
 * in the road and are left alone.
 *
 * The same goes for the roommates when a scene is played in the street
 * (the founder, 16 December: extras "keep moving behind and around them,
 * never frozen and never walking through the main cast"): each member of
 * the cast is a circle of `CROWD.spacing.castClearMetres` the crowd steps
 * round, instead of the crowd being hidden from the whole stage.
 *
 * Pure: no clock, no randomness.
 */

import { CROWD } from '@roomate/content';
import { outOfBlocks, type CrowdBlock } from './ground.js';

/** A vehicle on the road, as the crowd needs it: centre, heading, size. */
export interface CrowdVehicle {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, 0 is +Z: the way the vehicle points. */
  readonly facing: number;
  readonly length: number;
  readonly width: number;
}

/** Room a person keeps from a vehicle's side, metres: half a passing gap. */
export const VEHICLE_MARGIN_M = CROWD.spacing.passingGapMetres / 2;

/**
 * Where somebody at (`x`, `z`) stands once they are out of every vehicle:
 * their own spot if they are clear, else the nearest point just outside
 * the vehicle they are in. Three rounds, for two vehicles nose to tail.
 */
export function clearOfVehicles(
  vehicles: readonly CrowdVehicle[],
  x: number,
  z: number,
  margin: number = VEHICLE_MARGIN_M,
): { readonly x: number; readonly z: number } {
  let outX = x;
  let outZ = z;
  for (let round = 0; round < 3; round += 1) {
    let pushed = false;
    for (const vehicle of vehicles) {
      const halfLength = vehicle.length / 2 + margin;
      const halfWidth = vehicle.width / 2 + margin;
      const dx = outX - vehicle.x;
      const dz = outZ - vehicle.z;
      /* Too far for either axis: the common case, answered first. */
      if (dx * dx + dz * dz > halfLength * halfLength + halfWidth * halfWidth) continue;
      const fx = Math.sin(vehicle.facing);
      const fz = Math.cos(vehicle.facing);
      const along = dx * fx + dz * fz;
      const across = dx * fz - dz * fx;
      const intoLength = halfLength - Math.abs(along);
      const intoWidth = halfWidth - Math.abs(across);
      if (intoLength <= 0 || intoWidth <= 0) continue;
      pushed = true;
      if (intoWidth <= intoLength) {
        const shift = (across >= 0 ? 1 : -1) * intoWidth;
        outX += shift * fz;
        outZ -= shift * fx;
      } else {
        const shift = (along >= 0 ? 1 : -1) * intoLength;
        outX += shift * fx;
        outZ += shift * fz;
      }
    }
    if (!pushed) break;
  }
  return { x: outX, z: outZ };
}

/** Somebody the crowd walks round: a roommate playing a scene, or a player. */
export interface CrowdCastSpot {
  readonly x: number;
  readonly z: number;
  /** The room they are given, metres. Left out, a scene's (`castClearMetres`). */
  readonly room?: number;
}

/**
 * Where somebody at (`x`, `z`) stands once they are clear of the cast: their
 * own spot if they are, else pushed straight out from the nearest member to
 * `radius`. Three rounds, for a person between two of them.
 */
export function clearOfCast(
  cast: readonly CrowdCastSpot[],
  x: number,
  z: number,
  radius: number = CROWD.spacing.castClearMetres,
): { readonly x: number; readonly z: number } {
  let outX = x;
  let outZ = z;
  for (let round = 0; round < 3; round += 1) {
    let pushed = false;
    for (const spot of cast) {
      const dx = outX - spot.x;
      const dz = outZ - spot.z;
      const d = Math.hypot(dx, dz);
      const room = spot.room ?? radius;
      if (d >= room) continue;
      pushed = true;
      /* Dead centre: out to the side the scene's x runs, a choice that never flickers. */
      const ux = d > 1e-6 ? dx / d : 1;
      const uz = d > 1e-6 ? dz / d : 0;
      outX = spot.x + ux * room;
      outZ = spot.z + uz * room;
    }
    if (!pushed) break;
  }
  return { x: outX, z: outZ };
}

/**
 * Where somebody at (`x`, `z`), already out of the blocks, stands once they
 * are clear of the cast and the vehicles too.
 *
 * Giving a roommate room used to push a passer-by back over the counter the
 * roommate was being served at, and there they stayed, beside the keeper
 * (22 December). Pushed into a counter, they step along the front of it
 * instead, far enough to leave the same room.
 */
export function standClear(
  blocks: readonly CrowdBlock[] | undefined,
  vehicles: readonly CrowdVehicle[],
  cast: readonly CrowdCastSpot[],
  x: number,
  z: number,
  radius: number = CROWD.spacing.castClearMetres,
): { readonly x: number; readonly z: number } {
  const round = clearOfCast(cast, x, z, radius);
  const pushed = clearOfVehicles(vehicles, round.x, round.z);
  const out = outOfBlocks(blocks, pushed.x, pushed.z, true);
  const px = out.x - pushed.x;
  const pz = out.z - pushed.z;
  const depth = Math.hypot(px, pz);
  if (depth < 1e-6) return pushed;
  /* The way out of the counter, and the way along its front. */
  const nx = px / depth;
  const nz = pz / depth;
  for (const spot of cast) {
    const dx = out.x - spot.x;
    const dz = out.z - spot.z;
    const room = spot.room ?? radius;
    if (Math.hypot(dx, dz) >= room) continue;
    const off = dx * nx + dz * nz;
    const along = dx * nz - dz * nx;
    const need = Math.sqrt(Math.max(0, room * room - off * off)) * (along >= 0 ? 1 : -1);
    const side = { x: spot.x + nx * off + nz * need, z: spot.z + nz * off - nx * need };
    return outOfBlocks(blocks, side.x, side.z, true);
  }
  return out;
}
