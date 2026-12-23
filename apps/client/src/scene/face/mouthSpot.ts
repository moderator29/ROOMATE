/**
 * Where on his skin his mouth is drawn. The face system paints it at a
 * height in the model's bind space (`FACE_RIGS`), so the vertex there is
 * his mouth in any pose. Guessed at from the tip of his nose instead, it
 * came out two to five centimetres in front of the drawn one, and a bottle
 * was drunk from beside an open mouth.
 */

import type { BufferAttribute, InterleavedBufferAttribute } from 'three';
import type { FaceRig } from '@roomate/content';

/** How far from the middle, and from the height it is drawn at, in the model's units. */
const NEAR_X = 0.035;
const NEAR_Y = 0.015;
/** The middle of a mouth opened a little is under its line by this share of its half width. */
const OPEN_BELOW = 0.25;

/** The foremost vertex at his drawn mouth; -1 where this mesh has none. */
export function mouthVertex(
  position: BufferAttribute | InterleavedBufferAttribute,
  { mouth }: Pick<FaceRig, 'mouth'>,
): number {
  const y = mouth.y - OPEN_BELOW * mouth.halfWidth;
  let best = -1;
  let foremost = 0;
  for (let i = 0; i < position.count; i += 1) {
    if (Math.abs(position.getX(i)) > NEAR_X || Math.abs(position.getY(i) - y) > NEAR_Y) continue;
    const z = position.getZ(i);
    if (z <= foremost) continue;
    foremost = z;
    best = i;
  }
  return best;
}
