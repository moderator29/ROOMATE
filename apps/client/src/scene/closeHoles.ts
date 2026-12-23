/**
 * Closes the gaps his model came with.
 *
 * The Freeloader's file has six patches missing from his crown, under the
 * tufts: from above one looked into his head and saw the inside of his shirt
 * (23 December). Each is a ring of points he already has, with nothing drawn
 * between them. They are joined up here, so not one point of him moves and
 * his outline is the approved one.
 */

import { BufferAttribute, ShapeUtils, Vector2, type BufferGeometry } from 'three';

type Spot = readonly [number, number, number];

/** The rings, in order round each, in the model's own metres. */
const CROWN: readonly (readonly Spot[])[] = [
  [
    [-0.028, 0.946, 0.359],
    [0.015, 0.906, 0.34],
    [0.019, 0.889, 0.361],
  ],
  [
    [-0.028, 0.946, 0.359],
    [0.019, 0.889, 0.361],
    [0.004, 0.882, 0.397],
    [-0.052, 0.934, 0.402],
  ],
  [
    [-0.011, 0.899, 0.298],
    [-0.043, 0.954, 0.332],
    [0.015, 0.906, 0.34],
    [-0.028, 0.946, 0.359],
  ],
  [
    [0.015, 0.906, 0.34],
    [0.052, 0.889, 0.314],
    [0.088, 0.951, 0.373],
    [0.019, 0.889, 0.361],
  ],
  [
    [0.128, 0.934, 0.464],
    [0.078, 0.886, 0.4],
    [0.105, 0.909, 0.431],
    [0.074, 0.891, 0.425],
  ],
  [
    [0.122, 0.877, 0.486],
    [0.134, 0.857, 0.481],
    [0.137, 0.832, 0.557],
    [0.141, 0.832, 0.534],
  ],
];

/** Written to the millimetre above, so a point is his when it is this near. */
const SAME_M = 0.001;

/** Joins up each ring whose every point this body has; a body without them is left alone. */
export function closeHoles(geometry: BufferGeometry): void {
  const index = geometry.getIndex();
  if (index === null || geometry.userData['roomateHolesClosed'] === true) return;
  geometry.userData['roomateHolesClosed'] = true;
  const position = geometry.getAttribute('position');
  const lowest = Math.min(...CROWN.flat().map(([, y]) => y)) - SAME_M;
  const high: number[] = [];
  for (let i = 0; i < position.count; i += 1) if (position.getY(i) >= lowest) high.push(i);
  const find = ([x, y, z]: Spot): number | undefined =>
    high.find(
      (i) =>
        Math.abs(position.getX(i) - x) <= SAME_M &&
        Math.abs(position.getY(i) - y) <= SAME_M &&
        Math.abs(position.getZ(i) - z) <= SAME_M,
    );
  const added: number[] = [];
  for (const ring of CROWN) {
    const his = ring.map(find);
    /* Seen from above, which is where a crown is looked at from. */
    const plan = ring.map(([x, , z]) => new Vector2(x, z));
    for (const corner of ShapeUtils.triangulateShape(plan, [])) {
      const [a, b, c] = corner.map((k) => his[k]);
      if (a === undefined || b === undefined || c === undefined) return;
      /* Turned to face up: across x then z is down, the way the plan is laid. */
      const x = (i: number): number => position.getX(i);
      const z = (i: number): number => position.getZ(i);
      const up = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a)) > 0;
      added.push(...(up ? [a, b, c] : [a, c, b]));
    }
  }
  const joined = new (position.count > 65_535 ? Uint32Array : Uint16Array)(
    index.count + added.length,
  );
  for (let i = 0; i < index.count; i += 1) joined[i] = index.getX(i);
  joined.set(added, index.count);
  geometry.setIndex(new BufferAttribute(joined, 1));
}
