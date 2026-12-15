/**
 * The airfield's one reading of the sim clock per frame.
 *
 * Every part of the airport that moves with the aircraft (the fleet, the
 * jet bridges, the ground crews, the boards) asks for the poses at the same
 * fractional sim minute; the first ask in a frame computes them and the rest
 * share the answer.
 */

import { FLIGHTS } from '@roomate/content';
import { airfieldAt, type AircraftPose } from '@roomate/sim';

let read: () => number = () => 0;
let lastMinute = Number.NaN;
let lastPoses: readonly AircraftPose[] = [];

/** Where the airport reads the sim minute from: the game's clock, or a harness's own. */
export function setAirfieldClock(source: () => number): void {
  read = source;
  lastMinute = Number.NaN;
}

/** The fractional sim minute the airfield is drawn at, this frame. */
export function airfieldMinute(): number {
  return read();
}

/** Every aircraft at this frame's minute. */
export function airfieldPoses(): readonly AircraftPose[] {
  const minute = read();
  if (minute !== lastMinute) {
    lastMinute = minute;
    lastPoses = airfieldAt(minute, FLIGHTS.scheduleSeed);
  }
  return lastPoses;
}
