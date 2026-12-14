/** Lane 19's designed vehicles: the specs, the anchors and the curves they share. */

import { HALCYRA_LEDGER } from './halcyra-ledger.js';
import { TRAFFIC_DESIGNS } from './traffic.js';
import { HALCYRA_NOCTURNE } from './halcyra-nocturne.js';
import type { VehicleDesign } from './types.js';

export * from './types.js';
export * from './anchors.js';
export * from './profile.js';
export * from './kit.js';
export { TRAFFIC_DESIGNS } from './traffic.js';
export { HALCYRA_LEDGER, HALCYRA_NOCTURNE };

/** Every designed vehicle, in the founder's category order. */
export const VEHICLE_DESIGNS: readonly VehicleDesign[] = [
  HALCYRA_NOCTURNE,
  HALCYRA_LEDGER,
  ...TRAFFIC_DESIGNS,
];

/** A design by id, or `undefined`. */
export function designById(id: string): VehicleDesign | undefined {
  return VEHICLE_DESIGNS.find((design) => design.id === id);
}
