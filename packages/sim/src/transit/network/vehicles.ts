/**
 * Where every Tailway vehicle is at a minute.
 *
 * The same answer drives a train seen from a bridge, a bus standing at its
 * stop for Lane 12, and a dot on Lane 15's map. Between stops a vehicle eases
 * in and out (pulls away, cruises, brakes); at a stop it stands with its
 * doors open until the timetable's departure minute. It stands at its first
 * and last stop for a layover, doors open, so people can get on and off.
 */

import type { TailwayLine, TailwayMode } from '@roomate/content';
import { tailwayPoseAlong, tailwayTrack } from './geometry.js';
import {
  tailwayCalls,
  tailwayDayOf,
  tailwayDirections,
  tailwayLayoverMinutes,
  tailwayTripsOf,
  type TailwayDirection,
  type TailwayTrip,
} from './timetable.js';

export interface TailwayVehicle {
  readonly lineId: string;
  readonly mode: TailwayMode;
  readonly trip: TailwayTrip;
  readonly direction: TailwayDirection;
  /** Track distance in the outbound sense. */
  readonly distance: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  /** The stop it is standing at, or null between stops. */
  readonly atStop: string | null;
  /** The next stop it will call at, or null once it has arrived at the end. */
  readonly nextStop: string | null;
  /** Doors are open only while it stands at a stop. */
  readonly doorsOpen: boolean;
  readonly cars: number;
}

/** Eases a share of a run in and out: no jump in speed at either end. */
export function tailwayEaseRun(share: number): number {
  const u = Math.max(0, Math.min(1, share));
  return u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
}

/** Where one trip is at a minute, or null when it is not in service. */
export function tailwayVehicleOf(
  line: TailwayLine,
  trip: TailwayTrip,
  minute: number,
): TailwayVehicle | null {
  const calls = tailwayCalls(line, trip.direction);
  const first = calls[0];
  const final = calls[calls.length - 1];
  if (first === undefined || final === undefined) return null;
  const layover = tailwayLayoverMinutes(line);
  const t = minute - trip.starts;
  if (t < -layover || t >= final.arrive + layover) return null;

  let distance = first.distance;
  let atStop: string | null = first.stopId;
  let nextStop: string | null = calls[1]?.stopId ?? null;
  if (t >= final.arrive) {
    distance = final.distance;
    atStop = final.stopId;
    nextStop = null;
  } else if (t >= 0) {
    for (let i = 1; i < calls.length; i += 1) {
      const call = calls[i];
      const previous = calls[i - 1];
      if (call === undefined || previous === undefined) continue;
      if (t < call.arrive) {
        const span = call.arrive - previous.depart;
        const share = span <= 0 ? 1 : (t - previous.depart) / span;
        distance = previous.distance + (call.distance - previous.distance) * tailwayEaseRun(share);
        atStop = null;
        nextStop = call.stopId;
        break;
      }
      if (t < call.depart) {
        distance = call.distance;
        atStop = call.stopId;
        nextStop = calls[i + 1]?.stopId ?? null;
        break;
      }
    }
  }
  const pose = tailwayPoseAlong(tailwayTrack(line), distance, trip.direction === 1 && !line.ring);
  return {
    lineId: line.id,
    mode: line.mode,
    trip,
    direction: trip.direction,
    distance,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    heading: pose.heading,
    atStop,
    nextStop,
    doorsOpen: atStop !== null,
    cars: line.cars,
  };
}

/** Every vehicle of a line in service at an absolute sim minute. */
export function tailwayVehiclesOn(line: TailwayLine, minute: number): readonly TailwayVehicle[] {
  const out: TailwayVehicle[] = [];
  for (const direction of tailwayDirections(line)) {
    for (let day = tailwayDayOf(minute) - 1; day <= tailwayDayOf(minute) + 1; day += 1) {
      for (const trip of tailwayTripsOf(line, direction, day)) {
        const vehicle = tailwayVehicleOf(line, trip, minute);
        if (vehicle !== null) out.push(vehicle);
      }
    }
  }
  return out;
}
