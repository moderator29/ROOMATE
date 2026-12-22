/**
 * The drive, as the maps read it: the car's place each frame, and where each
 * of the player's vehicles stands.
 *
 * The drive lane's `world/transit/driveNav.ts` writes the real one, in these
 * shapes and by these names, and is not on this branch yet. When it lands,
 * this file becomes one line and nothing else in the lane changes:
 *
 *   export { driveNow, useParkedVehicles } from '../world/transit/driveNav.ts';
 *
 * Until then the harness writes the car with `feedDrive`, and the parked cars
 * are the ones a player has driven somewhere and left.
 */

import { useMemo } from 'react';
import { useDriving } from '../state/driving.ts';

export interface DriveNow {
  readonly driving: boolean;
  /** District metres. */
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly heading: number;
  readonly speedMps: number;
}

export interface ParkedVehicle {
  readonly vehicleId: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

const now: { -readonly [K in keyof DriveNow]: DriveNow[K] } = {
  driving: false,
  x: 0,
  z: 0,
  heading: 0,
  speedMps: 0,
};

/** The drive this frame. One reused record: read it, do not keep it. */
export function driveNow(): DriveNow {
  return now;
}

/** Harness only: stands in for the car's own report. */
export function feedDrive(next: DriveNow): void {
  Object.assign(now, next);
}

/** Every vehicle of the player's that is standing somewhere, without the one he is in. */
export function useParkedVehicles(): readonly ParkedVehicle[] {
  const left = useDriving((s) => s.left);
  const riding = useDriving((s) => s.riding);
  return useMemo(
    () =>
      Object.entries(left).flatMap(([vehicleId, { x, z, facing }]) =>
        vehicleId === riding?.vehicleId ? [] : [{ vehicleId, x, z, heading: facing }],
      ),
    [left, riding],
  );
}
