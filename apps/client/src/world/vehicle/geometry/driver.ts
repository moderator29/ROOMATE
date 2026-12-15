/**
 * A driver, as much as anyone sees of one through a windscreen: a head and
 * a pair of shoulders, low-detail, dark behind the tinted glass. Origin at
 * the head's middle.
 */

import { BufferGeometry, BoxGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function driverSilhouette(): BufferGeometry {
  const head = new SphereGeometry(0.11, 10, 8);
  const shoulders = new BoxGeometry(0.4, 0.18, 0.22);
  shoulders.translate(0, -0.22, -0.02);
  const merged = mergeGeometries([head, shoulders], false);
  head.dispose();
  shoulders.dispose();
  return merged ?? new BufferGeometry();
}
