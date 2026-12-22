/**
 * What the rest of the street has to know of the car being driven. `shown` is
 * written by the car itself (`StreetHeroCars`) and read by the drive, so that
 * nobody climbs into a car that has not come: he waits at the door. `door` is
 * the edge of its open door, written by the drive and read by whoever rides
 * past. A plain record, read and written inside `useFrame`.
 */
import { HERO_CAR } from '@roomate/content';
import { worldOf } from '../seat.ts';

interface Spot {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

export const drivenRig: { shown: boolean; door: Spot | null } = { shown: false, door: null };

/** Less open than this it is as good as shut. */
const AJAR = 0.1;

/** Where the trailing edge of the driver's door stands, `open` of the way, or null when it is shut. */
export function openDoor(car: Spot, open: number): Spot | null {
  if (open < AJAR) return null;
  const { hinge, reachM } = HERO_CAR.door.sweep.front;
  const swung = (open * HERO_CAR.door.openDeg.fl * Math.PI) / 180;
  const at = worldOf(
    {
      x: (hinge[0] + Math.sin(swung) * reachM) * HERO_CAR.fit,
      y: 0,
      z: (hinge[1] - Math.cos(swung) * reachM) * HERO_CAR.fit,
    },
    car,
  );
  return { x: at.x, z: at.z, facing: car.facing };
}
