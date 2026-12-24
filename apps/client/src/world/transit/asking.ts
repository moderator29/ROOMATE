/**
 * The player's car, as everybody else on the road has to know it: the way it
 * is asking for, for whoever is on foot in it (`roundCar.ts`), and its whole
 * outline, for the traffic, which would otherwise stop for the driver's seat
 * and not for the bonnet in front of it.
 */

import { vehicleKind } from '@roomate/content';
import { atWheel } from '../../scene/camera/driveLens.ts';
import type { AskingCar } from '../life/roundCar.ts';
import type { DrawnVehicle } from '../vehicle/drawn.ts';

export interface OutlinePoint {
  x: number;
  z: number;
  facing: number;
}

const WAY = { D: 1, R: -1, P: 0 } as const;

export function askingCar(): AskingCar | null {
  const { car } = atWheel;
  if (car === null) return null;
  const { length, width } = vehicleKind(car.kindId);
  const { x, z, facing } = car;
  return { x, z, facing, length, width, way: WAY[car.gear ?? 'P'], speedMps: car.speedMps ?? 0 };
}

/** Where along and across the car its outline is marked, as shares of half its length and width. */
const MARKS = [-1, -0.33, 0.33, 1].flatMap((along) => [-1, 0, 1].map((across) => [along, across]));

/** Points round the car, written into `out`. */
export function outlineOf(car: DrawnVehicle, out: OutlinePoint[]): readonly OutlinePoint[] {
  const { length, width } = vehicleKind(car.kindId);
  const fx = Math.sin(car.facing);
  const fz = Math.cos(car.facing);
  MARKS.forEach(([along = 0, across = 0], i) => {
    const point = (out[i] ??= { x: 0, z: 0, facing: 0 });
    point.x = car.x + (fx * along * length + fz * across * width) / 2;
    point.z = car.z + (fz * along * length - fx * across * width) / 2;
    point.facing = car.facing;
  });
  return out;
}
