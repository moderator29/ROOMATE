/**
 * A ride in the Overnight's lift, on the one shared lift machine.
 *
 * `packages/sim/src/lift` is every lift in the game (docs/LANES.md, "Every
 * building works"); this only maps the hotel's plate onto it. The car
 * starts at the floor the raccoon called it from, the floor he chose is a
 * car call, and `liftStep` moves it: doors shut, accelerate, cruise, brake,
 * chime, level, doors open. The ride is over when the doors open at his
 * floor, and only then is the crossing taken.
 */

import {
  OVERNIGHT_LIFT_TUNING,
  OVERNIGHT_STOPS,
  OVERNIGHT_STOREY,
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
} from '@roomate/sim';

/** The plate bottom first: the machine counts stops from the ground up. */
const BOTTOM_UP: readonly LiftStopDef[] = [...OVERNIGHT_STOPS].sort((a, b) => a.level - b.level);

export const OVERNIGHT_LIFT_SPEC: LiftSpec = liftSpec(
  BOTTOM_UP.map((stop) => stop.level * OVERNIGHT_STOREY),
  OVERNIGHT_LIFT_TUNING,
);

/** The machine's stop index for a served place, or null. */
export function stopIndexOf(place: string): number | null {
  const index = BOTTOM_UP.findIndex((stop) => stop.place === place);
  return index < 0 ? null : index;
}

/** What the indicator in the car reads at a stop index: G, 1 … 11, R. */
export function plateAt(index: number): string {
  return BOTTOM_UP[index]?.plate ?? '';
}

export interface Ride {
  readonly portal: PortalDef;
  readonly to: number;
  readonly state: LiftState;
  /** Seconds since the button was pressed. */
  readonly elapsed: number;
}

/** A ride for a lift portal at the Overnight, or null when it is not one. */
export function startRide(portal: PortalDef): Ride | null {
  if (portal.kind !== 'lift' || portal.to === null) return null;
  const from = stopIndexOf(portal.from);
  const to = stopIndexOf(portal.to);
  if (from === null || to === null || from === to) return null;
  const state = liftCarCall(OVERNIGHT_LIFT_SPEC, liftInit(OVERNIGHT_LIFT_SPEC, from), to);
  return { portal, to, state, elapsed: 0 };
}

export interface RideStep {
  readonly ride: Ride;
  readonly events: readonly LiftEvent[];
  /** True on the step the doors open at the chosen floor: take the crossing. */
  readonly arrived: boolean;
}

/** Move the car on by `dt` seconds. */
export function stepRide(ride: Ride, dt: number): RideStep {
  const done = liftStep(OVERNIGHT_LIFT_SPEC, ride.state, dt);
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
  return plateAt(liftDisplayStop(OVERNIGHT_LIFT_SPEC, ride.state));
}

/** Which way the arrow points: up, down, or none once level. */
export function rideDirection(ride: Ride): -1 | 0 | 1 {
  return ride.state.v > 0.05 ? 1 : ride.state.v < -0.05 ? -1 : 0;
}
