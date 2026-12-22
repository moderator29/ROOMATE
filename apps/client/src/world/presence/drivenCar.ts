/**
 * The vehicle the player is driving, as the people on foot see it.
 *
 * The road's vehicles are on the ground for the crowd through
 * `vehicleFootprints`; the player's own is left out of that list, because
 * the drive steps against it and a car cannot be in its own way. So it is
 * reported here instead: the crowd walks round it, and on its horn whoever
 * is in front of it hops aside (`life/nudge.ts`).
 *
 * Plain module state, no React: written and read inside `useFrame`.
 */

import type { CrowdVehicle } from '@roomate/sim';

let car: CrowdVehicle | null = null;
let horn = false;

/** Where the driven vehicle is, this frame; null once he is out of it. */
export function reportDrivenCar(vehicle: CrowdVehicle | null): void {
  car = vehicle;
  if (vehicle === null) horn = false;
}

export function drivenCar(): CrowdVehicle | null {
  return car;
}

/** The driver has sounded the horn at somebody. */
export function soundDrivenHorn(): void {
  horn = true;
}

/** Whether the horn has gone since this was last asked. Asked once a frame, by the crowd. */
export function takeDrivenHorn(): boolean {
  const heard = horn;
  horn = false;
  return heard;
}
