/**
 * The bicycles as a traffic fleet: the sim's own rules (`stepTraffic`), on
 * the cycle lanes, at a bicycle's pace, a few to a street.
 */

import { CYCLING, vehicleKind } from '@roomate/content';
import type { TrafficFleet } from '@roomate/sim';

export const BIKE_FLEET: TrafficFleet = {
  mix: [vehicleKind('bicycle')],
  maxVehicles: CYCLING.maxBikes,
  speedKph: CYCLING.speedKph,
};
