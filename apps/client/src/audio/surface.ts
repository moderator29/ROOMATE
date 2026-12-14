/**
 * What the raccoon is standing on.
 *
 * A step on a rug should not sound like a step on a tiled bathroom floor,
 * and the flat already knows which is which: every room carries a floor
 * kind, and every rug is an object with a footprint. This reads both and
 * answers in one word, so the footstep code never looks at the apartment.
 *
 * Pure and cheap: the rug list is built once, and a step is a handful of
 * comparisons against three or four rectangles.
 */

import { FLAT_3B, type FloorSurface } from '@roomate/content';

/**
 * Every floor the game knows. The flat answers three of them; the street
 * adds stone, tarmac and grass (`world/streetSurface.ts`).
 */
export type Surface = FloorSurface;

interface Patch {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Rugs, as floor rectangles. A rug only ever sits square to the room — the
 * apartment's own rule is that anything solid turns by a right angle — so a
 * quarter turn is handled by swapping width and depth rather than by
 * rotating the point.
 */
const RUGS: readonly Patch[] = FLAT_3B.objects
  .filter((object) => object.kind === 'rug')
  .map((rug) => {
    const turned = Math.round(Math.abs(rug.rotation) / 90) % 2 === 1;
    const halfW = (turned ? rug.depth : rug.width) / 2;
    const halfD = (turned ? rug.width : rug.depth) / 2;
    return {
      minX: rug.x - halfW,
      maxX: rug.x + halfW,
      minZ: rug.z - halfD,
      maxZ: rug.z + halfD,
    };
  });

export function surfaceAt(x: number, z: number): Surface {
  for (const rug of RUGS) {
    if (x >= rug.minX && x <= rug.maxX && z >= rug.minZ && z <= rug.maxZ) return 'rug';
  }
  for (const room of FLAT_3B.rooms) {
    const [minX, maxX] = room.x;
    const [minZ, maxZ] = room.z;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return room.floor === 'board' ? 'board' : 'tile';
    }
  }
  return 'board';
}
