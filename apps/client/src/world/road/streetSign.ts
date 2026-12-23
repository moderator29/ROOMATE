/**
 * The two plates of a round sign, clamped either side of its post, unit
 * radius, upright: the numeral reads the right way up from both ways along
 * the street and the post never crosses it.
 */

import { CircleGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** `clearM` is how far each plate stands off the post's middle line. */
export function signPlates(clearM: number, sides: number): BufferGeometry {
  const front = new CircleGeometry(1, sides).translate(0, 0, clearM);
  const back = new CircleGeometry(1, sides).rotateY(Math.PI).translate(0, 0, -clearM);
  const plates = mergeGeometries([front, back]);
  front.dispose();
  back.dispose();
  return plates;
}
