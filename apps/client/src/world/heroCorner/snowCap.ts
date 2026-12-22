/**
 * A lump of lying snow as a unit box with its edges taken off: eight corners
 * of three points each, shaded round.
 *
 * It stands in for a rounded box of 300 triangles. A cap on a sill is five
 * centimetres thick, so the rounding is a few millimetres and only its
 * shading is ever seen; the hero corner lays about 450 of them.
 */

import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

/** How much of the unit box each edge loses, as the rounded box had it. */
const BEVEL = 0.1;

const SIGNS = [-1, 1] as const;

export function snowCap(): BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];

  /* Corner `c` has one point on each of its three faces, in axis order. */
  for (const x of SIGNS)
    for (const y of SIGNS)
      for (const z of SIGNS)
        for (let axis = 0; axis < 3; axis += 1) {
          [x, y, z].forEach((sign, k) => {
            position.push(sign * (k === axis ? 0.5 : 0.5 - BEVEL));
            normal.push(k === axis ? sign : 0);
          });
        }

  const at = (corner: readonly number[], axis: number): number =>
    ((corner[0] ?? 0) * 4 + (corner[1] ?? 0) * 2 + (corner[2] ?? 0)) * 3 + axis;
  const point = (i: number): Vector3 => new Vector3().fromArray(position, i * 3);
  /** One flat piece, turned to face away from the middle. */
  const face = (...ring: readonly number[]): void => {
    const [a = 0, b = 0, c = 0] = ring;
    const from = point(a);
    const out = point(b).sub(from).cross(point(c).sub(from)).dot(from) > 0;
    for (let i = 1; i + 1 < ring.length; i += 1) {
      const second = ring[i] ?? 0;
      const third = ring[i + 1] ?? 0;
      index.push(a, out ? second : third, out ? third : second);
    }
  };

  for (let axis = 0; axis < 3; axis += 1) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    const corner = (side: number, onU: number, onV: number): number[] => {
      const c = [0, 0, 0];
      c[axis] = side;
      c[u] = onU;
      c[v] = onV;
      return c;
    };
    for (const side of [0, 1]) {
      /* The side of the box itself. */
      face(
        at(corner(side, 0, 0), axis),
        at(corner(side, 1, 0), axis),
        at(corner(side, 1, 1), axis),
        at(corner(side, 0, 1), axis),
      );
      /* The bevels that run along this axis, between its two neighbours. */
      for (const other of [0, 1])
        face(
          at(corner(0, side, other), u),
          at(corner(1, side, other), u),
          at(corner(1, side, other), v),
          at(corner(0, side, other), v),
        );
    }
  }
  for (const x of [0, 1])
    for (const y of [0, 1]) for (const z of [0, 1]) face(...[0, 1, 2].map((k) => at([x, y, z], k)));

  const made = new BufferGeometry();
  made.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  made.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  made.setIndex(index);
  return made;
}
