/**
 * How each vehicle drives: pull, brake and turn, kind by kind.
 *
 * `topSpeedKph` on the kind is how fast it goes; this is how it gets there
 * and how it comes round. One row for every kind in the catalogue, so a
 * scooter does not handle like a coach. The client's drive reads them
 * (`stepDrive`), and they are what the server checks a driver's pose
 * against: a car cannot have moved further than its own top speed allows.
 *
 * The hatchback is the reference: its row is the feel the drive was tuned
 * at. Everything else is that, heavier or lighter.
 */

import type { VehicleKindId } from './vehicles.js';

export interface VehicleHandling {
  /** Metres a second per second, pulling away. */
  readonly accelMps2: number;
  /** On the brake. Always more than the pull. */
  readonly brakeMps2: number;
  /**
   * How much of the steering becomes a turn, in radians a second per metre
   * a second. Higher turns tighter.
   */
  readonly turnPerSteer: number;
}

export const VEHICLE_HANDLING: Readonly<Record<VehicleKindId, VehicleHandling>> = {
  bicycle: { accelMps2: 2.4, brakeMps2: 5.5, turnPerSteer: 0.8 },
  scooter: { accelMps2: 3.4, brakeMps2: 6.5, turnPerSteer: 0.72 },
  motorcycle: { accelMps2: 5.6, brakeMps2: 8, turnPerSteer: 0.6 },
  compact: { accelMps2: 4, brakeMps2: 7.5, turnPerSteer: 0.6 },
  hatchback: { accelMps2: 4.2, brakeMps2: 7.5, turnPerSteer: 0.55 },
  sedan: { accelMps2: 4.2, brakeMps2: 7.5, turnPerSteer: 0.5 },
  family: { accelMps2: 3.8, brakeMps2: 7.2, turnPerSteer: 0.48 },
  suv: { accelMps2: 3.8, brakeMps2: 7, turnPerSteer: 0.46 },
  pickup: { accelMps2: 3.6, brakeMps2: 6.8, turnPerSteer: 0.44 },
  van: { accelMps2: 3.2, brakeMps2: 6.5, turnPerSteer: 0.4 },
  delivery: { accelMps2: 2.8, brakeMps2: 6.2, turnPerSteer: 0.36 },
  'large-suv': { accelMps2: 4.4, brakeMps2: 7.2, turnPerSteer: 0.44 },
  coach: { accelMps2: 2.2, brakeMps2: 5.5, turnPerSteer: 0.26 },
  flagcar: { accelMps2: 4.2, brakeMps2: 7.5, turnPerSteer: 0.5 },
  coupe: { accelMps2: 5.4, brakeMps2: 8.5, turnPerSteer: 0.52 },
  'city-bus': { accelMps2: 2.2, brakeMps2: 5.5, turnPerSteer: 0.26 },
};

/** The handling of one kind. */
export function handlingOf(id: VehicleKindId): VehicleHandling {
  return VEHICLE_HANDLING[id];
}
