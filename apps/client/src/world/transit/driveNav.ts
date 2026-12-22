/**
 * The drive, as a map reads it.
 *
 * The one module the driving map is built on: where the car is, which way it
 * points, how fast it goes, which street it is on, and where each of the
 * player's vehicles was left. Everything is in district metres and radians
 * about Y (0 points along +Z), the same as the rest of the street.
 *
 * `driveNow()` is written sixty times a second and is read in a frame loop
 * (or on a timer), never subscribed to: it is one record, reused, so read
 * the numbers and do not keep it. What changes a few times a session (is
 * he driving, which car, where one was left) is React state in
 * `state/driving.ts`: `useDriving((s) => s.riding)` and `useParkedVehicles`.
 */

import { useMemo } from 'react';
import type { VehicleKindId } from '@roomate/content';
import type { DistrictLayout, StreetSegment } from '@roomate/world';
import { useDriving, type DrivableVehicle } from '../../state/driving.ts';

export interface DriveNow {
  /** False on foot; the numbers are then where the last drive ended. */
  readonly driving: boolean;
  readonly vehicleId: string | null;
  readonly kindId: VehicleKindId | null;
  readonly x: number;
  readonly z: number;
  /** The way the nose points, radians. */
  readonly heading: number;
  /** Metres a second; negative in reverse. */
  readonly speedMps: number;
  /** The street it is on, or null off the road. */
  readonly road: CurrentRoad | null;
}

export interface CurrentRoad {
  /** `StreetSegment.id`, the same id the district's layout uses. */
  readonly streetId: string;
  readonly axis: 'x' | 'z';
  /** Metres from the street's `from` end. */
  readonly alongM: number;
}

type Writable<T> = { -readonly [K in keyof T]: T[K] };

const now: Writable<DriveNow> = {
  driving: false,
  vehicleId: null,
  kindId: null,
  x: 0,
  z: 0,
  heading: 0,
  speedMps: 0,
  road: null,
};

/** The drive this frame. One reused record: read it, do not keep it. */
export function driveNow(): DriveNow {
  return now;
}

/**
 * Which street a point is on, for a car pointing this way. At a junction two
 * streets hold the point: the one that runs the way the car does is the
 * one it is on, so a map does not flick to every side road it passes.
 */
export function roadAt(
  layout: DistrictLayout,
  x: number,
  z: number,
  heading: number,
): CurrentRoad | null {
  let best: { street: StreetSegment; with: number } | null = null;
  for (const street of layout.streets) {
    const half = street.width / 2 - layout.def.grid.pavement;
    const alongX = street.axis === 'x';
    const off = alongX ? Math.abs(z - street.from.z) : Math.abs(x - street.from.x);
    const at = alongX ? x : z;
    const a = alongX ? street.from.x : street.from.z;
    const b = alongX ? street.to.x : street.to.z;
    if (off > half || at < Math.min(a, b) || at > Math.max(a, b)) continue;
    const runs = Math.abs(alongX ? Math.sin(heading) : Math.cos(heading));
    if (best === null || runs > best.with) best = { street, with: runs };
  }
  if (best === null) return null;
  const { street } = best;
  const alongM = street.axis === 'x' ? Math.abs(x - street.from.x) : Math.abs(z - street.from.z);
  return { streetId: street.id, axis: street.axis, alongM };
}

const watching = new Set<() => void>();

/**
 * Told in the very frame the drive moved on, after `driveNow()` has the new
 * numbers: for something that writes one of them straight to the screen.
 * Not for React state. Returns what stops it.
 */
export function onDrive(tell: () => void): () => void {
  watching.add(tell);
  return () => {
    watching.delete(tell);
  };
}

/** Written by `DriveSeat` once a frame, and by nothing else. */
export function reportDrive(next: Omit<DriveNow, 'driving'>): void {
  Object.assign(now, next, { driving: true });
  for (const tell of watching) tell();
}

/** He is out of it: the numbers stay, as where it was left. */
export function endDrive(): void {
  now.driving = false;
  now.speedMps = 0;
  for (const tell of watching) tell();
}

export interface ParkedVehicle {
  readonly vehicleId: string;
  readonly kindId: VehicleKindId;
  readonly label: string;
  readonly colour: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

/**
 * Where every vehicle the player may drive is standing, for the "your car is
 * here" marker. The one he is in is left out: it is not parked.
 */
export function useParkedVehicles(): readonly ParkedVehicle[] {
  const kerb = useDriving((s) => s.kerb);
  const riding = useDriving((s) => s.riding);
  return useMemo(() => parkedOf(kerb, riding?.vehicleId ?? null), [kerb, riding]);
}

export function parkedOf(
  kerb: readonly DrivableVehicle[],
  ridingId: string | null,
): readonly ParkedVehicle[] {
  return kerb
    .filter((vehicle) => vehicle.vehicleId !== ridingId)
    .map(({ vehicleId, kindId, label, colour, x, z, facing }) => ({
      vehicleId,
      kindId,
      label,
      colour,
      x,
      z,
      heading: facing,
    }));
}
