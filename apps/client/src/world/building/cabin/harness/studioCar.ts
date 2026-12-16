/**
 * The one car the lift studio draws: Number 14's, standing at the ground
 * floor. Film 2 presses its buttons through `cabinCar.ts`, the same calls
 * a raccoon's press makes.
 */

import { NUMBER_14_CAR } from '../../../leisure/liftRide.ts';
import { createCabinCar } from '../cabinCar.ts';

export const STUDIO_CAR = createCabinCar(NUMBER_14_CAR, 0);
