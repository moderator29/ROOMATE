/**
 * What a district's ground is, at a point.
 *
 * The flat has known what is under a raccoon's feet since it had footsteps
 * — `apps/client/src/audio/surface.ts` reads the room's own floor kind — and
 * the street has known nothing at all, because the street had no footsteps.
 * Walking out of the front door took a player from boards and tile to a
 * silent pavement, which is the loudest thing missing from Market Row and
 * the cheapest to put back.
 *
 * Three answers, because the street is made of three things: the paving
 * either side of a carriageway, the carriageway itself, and the ground
 * beyond the district's own streets. Pure geometry — a handful of rectangle
 * tests against the block grid — with no renderer, no clock and no audio in
 * it, so the mapping from a surface to a sample stays in the client where
 * the samples are.
 */

import type { DistrictLayout, Rect } from './types.js';

export type DistrictSurface = 'pavement' | 'road' | 'ground';

/** How far outside a block's own footprint the paving runs, in metres. */
function pavementOf(layout: DistrictLayout): number {
  return layout.def.grid.pavement;
}

function within(rect: Rect, x: number, z: number, grow: number): boolean {
  return (
    x >= rect.x - grow &&
    x <= rect.x + rect.width + grow &&
    z >= rect.z - grow &&
    z <= rect.z + rect.depth + grow
  );
}

/**
 * The ground at a point, in the district's own metres.
 *
 * A block is a building plot with paving round it, so anything inside a
 * block or within the pavement's own width of one is paving; everything
 * else inside the district's bounds is carriageway. Standing *on* a block
 * means standing in a building, and a raccoon cannot — but the frontages
 * come right up to the paving and a step taken half inside one should not
 * fall through to tarmac, so the block itself answers `pavement` too.
 */
export function districtSurfaceAt(
  layout: DistrictLayout,
  x: number,
  z: number,
): DistrictSurface {
  const pavement = pavementOf(layout);
  for (const block of layout.blocks) {
    if (within(block, x, z, pavement)) return 'pavement';
  }
  const { bounds } = layout;
  if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) {
    return 'ground';
  }
  return 'road';
}
