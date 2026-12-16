/**
 * Which vehicles on a snow day are ploughs, and where their blade and
 * beacon sit (`SNOW_PLOUGH`). Pure, so the placement is tested without a
 * renderer; `Ploughs.tsx` draws it.
 */

import { SNOW_PLOUGH, vehicleKind, type VehicleKindId } from '@roomate/content';

/** A stable 0..1 from a vehicle id: the same pickup is a plough all day. */
function unitOf(id: number): number {
  const x = Math.sin(id * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function isPlough(id: number, kindId: VehicleKindId): boolean {
  return SNOW_PLOUGH.kinds.includes(kindId) && unitOf(id) < SNOW_PLOUGH.share;
}

export interface PloughPart {
  x: number;
  y: number;
  z: number;
  /** Radians about Y, as `DrawnVehicle.facing`: 0 is +Z. */
  yaw: number;
  /** Scale across, up and along. */
  sx: number;
  sy: number;
  sz: number;
}

export function emptyPart(): PloughPart {
  return { x: 0, y: 0, z: 0, yaw: 0, sx: 1, sy: 1, sz: 1 };
}

/** Writes the blade (a unit box scaled) and the beacon (a unit cylinder scaled) for one plough. */
export function placePlough(
  vehicle: {
    readonly x: number;
    readonly z: number;
    readonly facing: number;
    readonly kindId: VehicleKindId;
  },
  blade: PloughPart,
  beacon: PloughPart,
): void {
  const kind = vehicleKind(vehicle.kindId);
  const fx = Math.sin(vehicle.facing);
  const fz = Math.cos(vehicle.facing);
  const b = SNOW_PLOUGH.blade;
  const ahead = kind.length / 2 + b.aheadM;
  blade.x = vehicle.x + fx * ahead;
  blade.z = vehicle.z + fz * ahead;
  blade.y = b.liftM + b.heightM / 2;
  blade.yaw = vehicle.facing + b.angle;
  blade.sx = kind.width * b.widthOfVehicle;
  blade.sy = b.heightM;
  blade.sz = b.thickM;

  /* On the cabin roof, over the cabin's own middle. */
  const back = kind.cabinBackFrac * kind.length;
  beacon.x = vehicle.x - fx * back;
  beacon.z = vehicle.z - fz * back;
  beacon.y = kind.height + kind.cabinHeight + SNOW_PLOUGH.beacon.heightM / 2;
  beacon.yaw = vehicle.facing;
  beacon.sx = SNOW_PLOUGH.beacon.radiusM;
  beacon.sy = SNOW_PLOUGH.beacon.heightM;
  beacon.sz = SNOW_PLOUGH.beacon.radiusM;
}
