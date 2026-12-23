/**
 * A ground as wide as a district, in squares.
 *
 * As one sheet it was two triangles a kilometre long, and how deep a point
 * lies is worked out from its triangle's own corners. With them that far off,
 * and behind the lens too, the sheet two centimetres under Market Row's
 * road came out in front of it from one spot in six, and the tarmac was
 * white for as long as the lens stood there (23 December). In squares of 32
 * metres it never did, at 259 spots down four streets. The rails beside
 * the train were the same fault (`world/rail/ride/stripLengths.ts`).
 */

import { PlaneGeometry } from 'three';

/** The widest a square may be, metres. */
export const GROUND_SQUARE_M = 32;

/** Upright like any plane, its picture laid once across the whole of it. */
export function wideGround(width: number, depth: number): PlaneGeometry {
  const squares = (metres: number): number => Math.ceil(metres / GROUND_SQUARE_M);
  return new PlaneGeometry(width, depth, squares(width), squares(depth));
}
