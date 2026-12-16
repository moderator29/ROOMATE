/**
 * The car you stand in: one building's lift on the shared machine
 * (`packages/sim/src/lift`), with the buttons a raccoon presses inside it.
 *
 * Everything the cabin draws is read from here, so the cabin never shows a
 * thing the machine did not do: a button is lit while its call stands and
 * goes dark when the car answers it; the indicator reads the floor the car
 * is at or passing; the doors are as open as the machine says. A tail in
 * the closing doors is the machine's own door-reopen (`liftHoldDoors`).
 */

import {
  liftCarCall,
  liftCloseDoors,
  liftDisplayStop,
  liftHallCall,
  liftHoldDoors,
  liftInit,
  liftStep,
  type LiftEvent,
  type LiftState,
} from '@roomate/sim';
import { plateAt, type LiftCar } from '../../leisure/liftRide.ts';

export interface CabinCar {
  readonly lift: LiftCar;
  state: LiftState;
}

export function createCabinCar(lift: LiftCar, stop = 0): CabinCar {
  return { lift, state: liftInit(lift.spec, stop) };
}

/** Move the car on by `dt` seconds; what happened, for sound. */
export function stepCabin(car: CabinCar, dt: number): readonly LiftEvent[] {
  const done = liftStep(car.lift.spec, car.state, dt);
  car.state = done.state;
  return done.events;
}

/** A floor button inside the car, by stop index from the ground up. */
export function pressFloor(car: CabinCar, stop: number): void {
  car.state = liftCarCall(car.lift.spec, car.state, stop);
}

/** The landing's call button where the car stands: its doors open. */
export function callHere(car: CabinCar): void {
  car.state = liftHallCall(car.lift.spec, car.state, car.state.stop, 1);
}

/** Something in the doorway (a tail, say): closing doors go back open. */
export function blockDoors(car: CabinCar): void {
  car.state = liftHoldDoors(car.lift.spec, car.state);
}

/** The close-doors button. */
export function pressClose(car: CabinCar): void {
  car.state = liftCloseDoors(car.state);
}

/** True while a floor's button glows: its call is standing. */
export function buttonLit(car: CabinCar, stop: number): boolean {
  return car.state.carCalls.includes(stop);
}

/** What the indicator reads now. */
export function cabinDisplay(car: CabinCar): string {
  return plateAt(car.lift, liftDisplayStop(car.lift.spec, car.state));
}

/** The arrow on the indicator: up, down, or none. */
export function cabinDirection(car: CabinCar): -1 | 0 | 1 {
  return car.state.v > 0.05 ? 1 : car.state.v < -0.05 ? -1 : 0;
}
