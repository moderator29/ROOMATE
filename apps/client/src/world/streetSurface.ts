/**
 * What a raccoon is walking on, out of doors.
 *
 * The flat has had footsteps since it had an ear, and the street has had
 * none: `Footsteps` was mounted inside `HouseScene` only, so the front door
 * was the point where the game stopped making the one sound a player makes
 * themselves. The city's bed and its rain have been playing out here for a
 * while (the sound engine, `apps/client/src/audio/engine/`), which is why the street
 * was not silent — but a bed is weather, not a body. Nothing answered the
 * stick.
 *
 * Paving, tarmac and grass each have their own barefoot step (Lane 29), so
 * the difference is audible the moment a player steps off a kerb or onto
 * the square's lawn, which is the point.
 *
 * The geometry is `districtSurfaceAt` in `packages/world`, tested there
 * against the real Market Row. This file is only the mapping from a ground
 * to a sample, which is the one half of it the renderer owns.
 */

import { SQUARE_GROUND } from '@roomate/content';
import { districtSurfaceAt, type DistrictLayout } from '@roomate/world';
import type { Surface } from '../audio/surface.ts';

/**
 * Which footstep each outdoor ground sounds like.
 *
 * The steps table (`STEPS`) knows three grounds out of doors: the
 * pavement is paving (a pad on stone), the road is tarmac (the same pad,
 * duller), and past the streets is grass and earth.
 */
const SOUND_OF = {
  pavement: 'paving',
  road: 'tarmac',
  ground: 'grass',
} as const satisfies Record<string, Surface>;

interface Patch {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Fairlight Square's lawn panels, in district metres. */
function lawnsOf(layout: DistrictLayout): readonly Patch[] {
  const square = layout.square;
  if (square === null) return [];
  const cx = square.x + square.width / 2;
  const cz = square.z + square.depth / 2;
  return SQUARE_GROUND.lawns.map((lawn) => ({
    minX: cx + lawn.x - lawn.width / 2,
    maxX: cx + lawn.x + lawn.width / 2,
    minZ: cz + lawn.z - lawn.depth / 2,
    maxZ: cz + lawn.z + lawn.depth / 2,
  }));
}

/** A reader for `Footsteps`, bound to one district. */
export function streetSurfaceOf(layout: DistrictLayout): (x: number, z: number) => Surface {
  const lawns = lawnsOf(layout);
  return (x, z) => {
    for (const lawn of lawns) {
      if (x >= lawn.minX && x <= lawn.maxX && z >= lawn.minZ && z <= lawn.maxZ) return 'grass';
    }
    return SOUND_OF[districtSurfaceAt(layout, x, z)];
  };
}
