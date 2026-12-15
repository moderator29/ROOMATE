/**
 * Which real modelled car each vehicle kind is drawn as (15 December 2026,
 * the realism sweep: "no rubbish cars").
 *
 * The cars are seven CC-BY models by one author, refined by
 * `tools/world/refine-vehicles.ts` into one file whose parts share one set
 * of trim textures: plates and badges removed, real metres, nose to +Z, a
 * far level of detail. A kind with no entry keeps its code-built body until
 * a real model exists for it (two-wheelers and the buses, for now).
 *
 * The model is drawn at its own measured size; the kind's `length` still
 * spaces the traffic. Paint is the kind's own colour on a clearcoat.
 */

import type { VehicleKindId } from './vehicles.js';

/** Served from `apps/client/public`, streamed after the first screen. */
export const STREET_CARS_URL = '/assets/library/vehicles/street-cars.glb';

/** The model each kind wears: the car's name inside the file. */
export const VEHICLE_MODELS: Partial<Readonly<Record<VehicleKindId, string>>> = {
  compact: 'compact07',
  hatchback: 'ace11',
  sedan: 'kiri10',
  family: 'kiri10',
  suv: 'urban10',
  'large-suv': 'urban10',
  pickup: 'urban10',
  van: 'shvan92',
  delivery: 'lct07',
  flagcar: 'kiri10',
  coupe: 'sigil07',
};

/** How the paint and glass read: a real clearcoat, a dark tinted glass. */
export const VEHICLE_FINISH = {
  paintMetalness: 0.45,
  paintRoughness: 0.38,
  clearcoat: 1,
  clearcoatRoughness: 0.06,
  glassColour: '#20262c',
  glassOpacity: 0.86,
  /** Headlamp glow at full beam, on the lamp atlas. */
  lampGlow: 2.4,
  /** Past this many metres a car draws its far level. */
  detailM: 26,
} as const;
