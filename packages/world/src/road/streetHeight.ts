/**
 * How high the ground is anywhere on a district's streets: the road and its
 * footways (`footwayHeight`), and behind them the blocks, which are where the
 * shop doors, the café tables and the square are.
 *
 * One function for anything that stands on the street. A block is one slab,
 * flush with the back of the footway (`blockGround`), and the square is paved
 * on its block's slab, so both are simply the slab's top.
 *
 * What a district must provide: `blocks`, a rectangle for every slab it draws
 * behind its footways at the kerb's height. A generated district has them in
 * its layout; one laid out by hand (Tower Quay) has to list the ones it draws.
 * A place with hills of its own and no kerbs (the Green) does not want this:
 * it already has its ground's height.
 *
 * A district that gives none is refused, and one that forgets some is caught
 * by `streetHoles`, which its own test should hold to nothing. In play a hole
 * still says nought: a raccoon a step low is better than a game stopped.
 */

import { SQUARE_SURFACE_Y } from '@roomate/content';
import type { Bounds, Rect } from '../district/types.js';
import { roadGround, type GroundHeight, type KerbLine } from './footwayHeight.js';

/** The top of a block's slab: what the square and every shop front stand on. */
export const BLOCK_TOP_Y = SQUARE_SURFACE_Y;

export interface StreetRoads {
  readonly kerbs: readonly KerbLine[];
}

/** What a district must say about itself for its streets to be stood on. */
export interface StreetSlabs {
  readonly blocks: readonly Rect[];
}

/** The height at a point, or null where the footway has ended and no slab begins. */
function groundOf(
  roads: StreetRoads,
  district: StreetSlabs,
): (x: number, z: number) => number | null {
  if (district.blocks.length === 0) {
    throw new Error(
      'streetHeight: this district lists no blocks, so everybody behind its footways would stand in the paving. Give it a rectangle for every slab it draws.',
    );
  }
  const road = roadGround(roads);
  return (x, z) => {
    const paved = road(x, z);
    if (paved !== null && paved >= BLOCK_TOP_Y) return paved;
    const onBlock = district.blocks.some(
      (b) => x >= b.x && x <= b.x + b.width && z >= b.z && z <= b.z + b.depth,
    );
    /* Where a block runs under a falling footway, the higher of the two is what shows. */
    return onBlock ? BLOCK_TOP_Y : paved;
  };
}

export function streetHeight(roads: StreetRoads, district: StreetSlabs): GroundHeight {
  const ground = groundOf(roads, district);
  return (x, z) => ground(x, z) ?? 0;
}

/** For tests: every place in an area where a footway ends and nothing is said to begin. */
export function streetHoles(
  roads: StreetRoads,
  district: StreetSlabs,
  area: Bounds,
  everyM = 0.5,
): readonly { readonly x: number; readonly z: number }[] {
  const ground = groundOf(roads, district);
  const holes: { x: number; z: number }[] = [];
  for (let x = area.minX; x <= area.maxX; x += everyM) {
    for (let z = area.minZ; z <= area.maxZ; z += everyM) {
      if (ground(x, z) === null) holes.push({ x, z });
    }
  }
  return holes;
}
