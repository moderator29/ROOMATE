/**
 * One buffer out of many primitives.
 *
 * A worn thing is drawn once per raccoon per frame, and three.js batches on a
 * geometry **and** a material together: a cap built from a crown mesh and a
 * peak mesh is two draw calls however the colours are shared. Merging the
 * parts that share a colour before they are ever mounted turns a garment of
 * seven primitives into one or two batches, which is what keeps the clothing
 * inside ROOMATE's forty-call budget.
 *
 * Merged once, at module scope, and shared by every raccoon wearing the
 * thing — never per character and never per frame.
 */

import { BoxGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Merge primitives that share a colour into the single buffer that is drawn.
 *
 * The parts are disposed on the way: their data is in the merged buffer and
 * nothing else holds them.
 */
export function fuseGeometry(parts: readonly BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries([...parts], false);
  if (merged !== null) {
    for (const part of parts) part.dispose();
    return merged;
  }
  /*
   * `mergeGeometries` returns null only when the parts disagree on their
   * attributes, and every caller passes three.js primitives with the same
   * position, normal and uv set. Keeping the first part rather than throwing
   * means a thing is still worn if that ever stops being true.
   */
  return parts[0] ?? new BoxGeometry(0.06, 0.06, 0.06);
}
