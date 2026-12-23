/** Many small still pieces, each its own colour, as one geometry: one draw instead of a dozen. */

import { BoxGeometry, BufferAttribute, Color, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Tinted = readonly [geometry: BufferGeometry, colour: string];

/** Merges the pieces and lets go of them. */
export function mergeTinted(pieces: readonly Tinted[]): BufferGeometry {
  const parts = pieces.map(([geometry, colour]) => {
    const count = geometry.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    const c = new Color(colour);
    for (let v = 0; v < count; v += 1) c.toArray(colours, v * 3);
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
    return geometry;
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => {
    part.dispose();
  });
  return merged;
}

/** A box of this size with its middle here. */
export function boxAt(
  [width, height, depth]: readonly [number, number, number],
  [x, y, z]: readonly [number, number, number],
): BufferGeometry {
  return new BoxGeometry(width, height, depth).translate(x, y, z);
}
