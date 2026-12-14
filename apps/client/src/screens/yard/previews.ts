/**
 * The showroom still for each vehicle on sale.
 *
 * "Model preview" is one of the fields the founder asked a forecourt listing
 * to carry, and a glyph is not one: three vehicles at three prices were all
 * drawn as the same bicycle. These are real renders of the real models, made
 * by `tests/e2e/vehicle-previews.spec.ts` on lane W's turntable and served
 * as plain images, so a dozen rows cost the screen no WebGL.
 *
 * The paint below is each kind's first colour, which is the paint the first
 * one you buy arrives in — `colourFor` in `packages/sim/src/transit/owning.ts`
 * hands that one out first, so the picture is not a lie about the vehicle you
 * get. It is written out here rather than read from the content tables
 * because the spec that renders the pictures runs outside the workspace and
 * cannot import them; `previews.test.ts` holds it to the tables and fails the
 * moment a kind is repainted, priced, added or withdrawn.
 */

import type { VehicleKindId } from '@roomate/content';

/** Kind id to the body colour it is photographed in. */
export const SHOWROOM_PAINT: Readonly<Partial<Record<VehicleKindId, string>>> = {
  bicycle: '#2f6b5a',
  scooter: '#e8e4dc',
  motorcycle: '#2b2e33',
  compact: '#3c6e8f',
  hatchback: '#b3342b',
  sedan: '#8d939a',
  family: '#4a5a4c',
  suv: '#2c3035',
  pickup: '#9e2a22',
  van: '#eceae5',
  delivery: '#e8e6e1',
  'large-suv': '#15171a',
  coupe: '#9c1c1f',
};

/** Where the client serves the still from. */
export function previewSrc(id: VehicleKindId): string {
  return `/vehicles/${id}.png`;
}
