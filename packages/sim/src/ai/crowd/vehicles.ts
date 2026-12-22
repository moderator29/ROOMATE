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

/** Somebody the crowd walks round: a roommate playing a scene. */
export interface CrowdCastSpot {
  readonly x: number;
  readonly z: number;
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
      if (d >= radius) continue;
      pushed = true;
      /* Dead centre: out to the side the scene's x runs, a choice that never flickers. */
      const ux = d > 1e-6 ? dx / d : 1;
      const uz = d > 1e-6 ? dz / d : 0;
      outX = spot.x + ux * radius;
      outZ = spot.z + uz * radius;
    }
    if (!pushed) break;
  }
  return { x: outX, z: outZ };
}
