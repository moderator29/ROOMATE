/**
 * What the destination registry needs from a generated district: its doors
 * and its streets.
 *
 * The registry's join lives in `packages/sim/src/navigation`, which cannot
 * import this package (this one depends on it), so the generated street
 * hands its facts across in navigation's own shapes. The world and the map
 * then read one set of doors: the doorstep a journey ends at is the door the
 * map measured the distance to.
 */

import type { NavDoor, StreetNetwork } from '@roomate/sim';
import { facingRadians } from './district/kit.js';
import type { DistrictLayout } from './district/types.js';

/** How far out from a door a raccoon stands when it arrives there. */
export const DOORSTEP_M = 1.4;

/** How far from a street centre line a point may be and still be on the network. */
const STREET_REACH_M = 40;

/**
 * Every door the generator laid, as the doorstep in front of it, keyed by the
 * place the building is, in district metres.
 *
 * `entrance.facing` points at the door — somebody standing at a door is
 * looking at it — so the doorstep is a pace back along that direction, which
 * is the pavement, and the arriving raccoon keeps the facing. A square has no
 * door: it is arrived at on the pavement in the middle of its east edge,
 * the side the Row's parade faces, looking in (its rect is a corner and a
 * size, not a centre, and its edge is the kerb).
 */
export function districtDoors(layout: DistrictLayout): ReadonlyMap<string, NavDoor> {
  const doors = new Map<string, NavDoor>();
  for (const building of layout.buildings) {
    if (building.place === null) continue;
    const facing = facingRadians(building.entrance.facing);
    doors.set(building.place, {
      x: building.entrance.x - Math.sin(facing) * DOORSTEP_M,
      z: building.entrance.z - Math.cos(facing) * DOORSTEP_M,
      facing,
    });
  }
  const square = layout.square;
  if (square !== null) {
    doors.set(square.id, {
      x: square.x + square.width - DOORSTEP_M,
      z: square.z + square.depth / 2,
      facing: -Math.PI / 2,
    });
  }
  return doors;
}

/** The district's streets, as centre lines offset to city metres. */
export function districtStreets(
  layout: DistrictLayout,
  origin: { readonly x: number; readonly z: number },
): StreetNetwork {
  return {
    lines: layout.streets.map((street) => ({
      from: { x: origin.x + street.from.x, z: origin.z + street.from.z },
      to: { x: origin.x + street.to.x, z: origin.z + street.to.z },
    })),
    reachM: STREET_REACH_M,
  };
}
