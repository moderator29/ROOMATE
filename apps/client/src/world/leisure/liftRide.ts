/**
 * A ride in a building's lift, on the one shared lift machine: Number 14's
 * and the Overnight's.
 *
 * `packages/sim/src/lift` is every lift in the game (docs/LANES.md, "Every
 * building works"); this only maps each building's plate onto it. Number
 * 14's lift used to be a jump cut from the panel to the landing; it now
 * rides like the hotel's. The car
 * starts at the floor the raccoon called it from, the floor he chose is a
 * car call, and `liftStep` moves it: doors shut, accelerate, cruise, brake,
 * chime, level, doors open. The ride is over when the doors open at his
 * floor, and only then is the crossing taken.
 */

import {
  LIFT,
  NUMBER_14_STOPS,
  OVERNIGHT_LIFT_TUNING,
  OVERNIGHT_STOPS,
  OVERNIGHT_STOREY,
  TERN_LIFT_STOPS,
  TERN_LIFT_TUNING,
  TERN_STOREY,
  type LiftStopDef,
  type PortalDef,
} from '@roomate/content';
import {
  liftCarCall,
  liftDisplayStop,
  liftInit,
  liftSpec,
  liftStep,
  type LiftEvent,
  type LiftSpec,
  type LiftState,
  type LiftTuning,
} from '@roomate/sim';

/** One building's car: its plate bottom first (the machine counts stops from the ground up) and its spec. */
export interface LiftCar {
  readonly stops: readonly LiftStopDef[];
  readonly spec: LiftSpec;
}

function car(plate: readonly LiftStopDef[], storey: number, tuning: LiftTuning): LiftCar {
  const stops = [...plate].sort((a, b) => a.level - b.level);
  const { speed, accel, doorTime, dwell, chimeLead } = tuning;
  return {
    stops,
    spec: liftSpec(
      stops.map((stop) => stop.level * storey),
      { speed, accel, doorTime, dwell, chimeLead },
    ),
  };
}

/** Number 14's storey, floor to floor, metres: the street's own (`SURROUND.storeyHeight`). */
const NUMBER_14_STOREY = 3;

export const OVERNIGHT_CAR: LiftCar = car(OVERNIGHT_STOPS, OVERNIGHT_STOREY, OVERNIGHT_LIFT_TUNING);
/** Number 14's own car: it rides and counts like the Overnight's, never a jump cut. */
export const NUMBER_14_CAR: LiftCar = car(NUMBER_14_STOPS, NUMBER_14_STOREY, LIFT);

/** Tern House's car, lobby to seventeen: Film 1 rides it to the twelfth. */
export const TERN_CAR: LiftCar = car(TERN_LIFT_STOPS, TERN_STOREY, TERN_LIFT_TUNING);

const CARS: readonly LiftCar[] = [NUMBER_14_CAR, OVERNIGHT_CAR];

/** The machine's stop index for a served place on this car, or null. */
export function stopIndexOf(lift: LiftCar, place: string): number | null {
  const index = lift.stops.findIndex((stop) => stop.place === place);
  return index < 0 ? null : index;
}

/** What the indicator in the car reads at a stop index: G, 1, 2 … */
export function plateAt(lift: LiftCar, index: number): string {
  return lift.stops[index]?.plate ?? '';
}

export interface Ride {
  readonly lift: LiftCar;
  readonly portal: PortalDef;
  readonly to: number;
  readonly state: LiftState;
  /** Seconds since the button was pressed. */
  readonly elapsed: number;
}

/** A ride for a lift portal in a building with a riding car, or null when it is not one. */
export function startRide(portal: PortalDef): Ride | null {
  if (portal.kind !== 'lift' || portal.to === null) return null;
  for (const lift of CARS) {
    const from = stopIndexOf(lift, portal.from);
    const to = stopIndexOf(lift, portal.to);
    if (from === null || to === null || from === to) continue;
    const state = liftCarCall(lift.spec, liftInit(lift.spec, from), to);
    return { lift, portal, to, state, elapsed: 0 };
  }
  return null;
}

export interface RideStep {
  readonly ride: Ride;
  readonly events: readonly LiftEvent[];
  /** True on the step the doors open at the chosen floor: take the crossing. */
  readonly arrived: boolean;
}

/** Move the car on by `dt` seconds. */
export function stepRide(ride: Ride, dt: number): RideStep {
  const done = liftStep(ride.lift.spec, ride.state, dt);
  const arrived = done.events.some(
    (event) => event.kind === 'doors-open' && event.stop === ride.to,
  );
  return {
    ride: { ...ride, state: done.state, elapsed: ride.elapsed + dt },
    events: done.events,
    arrived,
  };
}

/** The indicator's number now. */
export function rideDisplay(ride: Ride): string {
  return plateAt(ride.lift, liftDisplayStop(ride.lift.spec, ride.state));
}

/** Which way the arrow points: up, down, or none once level. */
export function rideDirection(ride: Ride): -1 | 0 | 1 {
  return ride.state.v > 0.05 ? 1 : ride.state.v < -0.05 ? -1 : 0;
}
