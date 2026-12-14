/** Lane 19's designed vehicles: the specs, the anchors and the curves they share. */

import { SOLENNE_LEDGER } from './solenne-ledger.js';
import { SOLENNE_NOCTURNE } from './solenne-nocturne.js';
import type { VehicleDesign } from './types.js';

export * from './types.js';
export * from './anchors.js';
export * from './profile.js';
export { SOLENNE_LEDGER, SOLENNE_NOCTURNE };

/** Every designed vehicle, in the founder's category order. */
export const VEHICLE_DESIGNS: readonly VehicleDesign[] = [SOLENNE_NOCTURNE, SOLENNE_LEDGER];

/** A design by id, or `undefined`. */
export function designById(id: string): VehicleDesign | undefined {
  return VEHICLE_DESIGNS.find((design) => design.id === id);
}
