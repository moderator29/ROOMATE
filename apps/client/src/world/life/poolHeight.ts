/**
 * How high a painted pool of light lies: just over the highest ground it
 * reaches. A lamp leans out over the kerb, so the ground under its lantern
 * is the road, and a pool laid at that height is under the pavement and lights
 * none of it. Lifted a kerb's height over the road it still lights the road,
 * because it only brightens what is seen through it.
 */

import { LAMPS } from '@roomate/content';
import type { GroundHeight } from '@roomate/world';

/** Points round the rim that are asked, beside the middle: enough to find a pavement on any side. */
const ROUND = 8;

export function poolHeight(
  pool: { readonly x: number; readonly z: number; readonly radius: number },
  ground: GroundHeight,
): number {
  let top = ground(pool.x, pool.z);
  for (let i = 0; i < ROUND; i += 1) {
    const angle = (i / ROUND) * Math.PI * 2;
    const reach = pool.radius / 2;
    top = Math.max(top, ground(pool.x + Math.cos(angle) * reach, pool.z + Math.sin(angle) * reach));
  }
  return top + LAMPS.poolClearanceM;
}
