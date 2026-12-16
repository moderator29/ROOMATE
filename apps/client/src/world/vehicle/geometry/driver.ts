/**
 * A driver, as much as anyone sees of one through a windscreen: a raccoon's
 * head with its two ears, the shoulders and the top of the chest, rounded
 * and low in detail, in shade behind the tinted glass. Origin at the head's
 * middle; the face looks down +Z, the way the vehicle drives.
 */

import { BufferGeometry, ConeGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function driverSilhouette(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  /* The head: a little wider than tall, as a raccoon's is. */
  const head = new SphereGeometry(0.11, 12, 9);
  head.scale(1.12, 0.95, 1);
  parts.push(head);
  /* The muzzle, forward of the head. */
  const muzzle = new SphereGeometry(0.05, 8, 6);
  muzzle.scale(0.9, 0.8, 1.2);
  muzzle.translate(0, -0.03, 0.1);
  parts.push(muzzle);
  /* Two ears, rounded cones tipped out a little. */
  for (const side of [-1, 1]) {
    const ear = new ConeGeometry(0.038, 0.075, 8);
    ear.rotateZ(-side * 0.35);
    ear.translate(side * 0.075, 0.115, -0.01);
    parts.push(ear);
  }
  /* Shoulders and the top of the chest, one rounded mass under the head. */
  const shoulders = new SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  shoulders.scale(1.1, 0.75, 0.65);
  shoulders.translate(0, -0.28, -0.03);
  parts.push(shoulders);
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged ?? new BufferGeometry();
}
