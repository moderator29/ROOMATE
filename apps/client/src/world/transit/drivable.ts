/**
 * Which of the player's own vehicles they are standing next to.
 *
 * No React and no three.js: a list of vehicles and a point on the pavement
 * in, the one whose door is within reach out. The reach test itself is the
 * sim's — `canEnter` in `packages/sim/src/transit/driving.ts` measures to
 * the driver's door rather than to the middle of the car, which is why
 * walking up to the boot does not offer you the wheel.
 */

import { vehicleKind } from '@roomate/content';
import { canEnter, doorSpot, parkedAt, type Spot } from '@roomate/sim';
import type { DrivableVehicle } from '../../state/driving.ts';
import type { KerbVehicle } from './parked.ts';

/** The player's kerb row, as vehicles that could be got into. */
export function drivablesOf(kerb: readonly KerbVehicle[]): readonly DrivableVehicle[] {
  return kerb.map(({ record, drawn }) => ({
    vehicleId: record.id,
    kindId: record.kindId,
    colour: record.colour,
    label: vehicleKind(record.kindId).label,
    x: drawn.x,
    z: drawn.z,
    facing: drawn.facing,
  }));
}

/** Where the driver's door of one of them is. */
export function doorOf(vehicle: DrivableVehicle): Spot {
  return doorSpot(parkedAt(vehicle.x, vehicle.z, vehicle.facing), vehicleKind(vehicle.kindId));
}

/**
 * The nearest one a raccoon standing at `at` could get into, or null.
 *
 * Nearest by its door, not by its body: of two cars parked nose to tail the
 * one you are offered is the one whose door you are beside.
 */
export function nearestDrivable(
  vehicles: readonly DrivableVehicle[],
  at: { readonly x: number; readonly z: number },
): DrivableVehicle | null {
  let best: { vehicle: DrivableVehicle; away: number } | null = null;
  for (const vehicle of vehicles) {
    const kind = vehicleKind(vehicle.kindId);
    const pose = parkedAt(vehicle.x, vehicle.z, vehicle.facing);
    if (!canEnter(pose, kind, at)) continue;
    const door = doorSpot(pose, kind);
    const away = Math.hypot(door.x - at.x, door.z - at.z);
    if (best === null || away < best.away) best = { vehicle, away };
  }
  return best === null ? null : best.vehicle;
}
