/** The dark, soaked stone under the jets: a rounded field whose edge wanders and dries out. */

import { BufferAttribute, BufferGeometry, Color } from 'three';

const AROUND = 72;
const STONE = '#4f4c48';
const DAMP = '#7d766b';
const JOINT = '#2f2d2b';
/** Rings from the middle out, as shares of the reach, and how wet each is. */
const RINGS = [
  [0.02, 1],
  [0.8, 1],
  [0.95, 0.7],
  [1.05, 0],
] as const;
/** The slabs under the water: how far apart their joints are, and how wide. */
const SLAB = { x: 1.6, z: 0.8, joint: 0.016 } as const;
const Y = 0.021;

export function soakedGround(halfWidth: number, halfDepth: number): BufferGeometry {
  const wetStone = new Color(STONE);
  const dampStone = new Color(DAMP);
  const shade = new Color();
  const position: number[] = [];
  const colour: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  RINGS.forEach(([ring, wet], r) => {
    for (let k = 0; k <= AROUND; k += 1) {
      const turn = (k / AROUND) * Math.PI * 2;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      /* A rounded oblong, not an ellipse: the grid is square. */
      const reach = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25;
      const stray = 1 + 0.02 * Math.sin(turn * 3 + 0.8) + 0.012 * Math.sin(turn * 7 + 2);
      const out = ring * reach * (ring > 0.8 ? stray : 1);
      position.push(c * out * halfWidth, Y, s * out * halfDepth);
      shade.lerpColors(dampStone, wetStone, wet).toArray(colour, colour.length);
      normal.push(0, 1, 0);
      if (r === 0 || k === AROUND) continue;
      const a = (r - 1) * (AROUND + 1) + k;
      const b = a + AROUND + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  });
  const joint = new Color(JOINT);
  const line = (x: number, z: number, halfX: number, halfZ: number): void => {
    const base = position.length / 3;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      position.push(x + sx * halfX, Y + 0.002, z + sz * halfZ);
      joint.toArray(colour, colour.length);
      normal.push(0, 1, 0);
    }
    index.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  const [reachX, reachZ] = [halfWidth * 0.88, halfDepth * 0.88];
  let row = 0;
  for (let z = -reachZ; z <= reachZ; z += SLAB.z, row += 1) {
    line(0, z, reachX, SLAB.joint / 2);
    if (z + SLAB.z > reachZ) continue;
    for (let x = -reachX + (row % 2 === 0 ? 0.8 : 1.6); x < reachX; x += SLAB.x)
      line(x, z + SLAB.z / 2, SLAB.joint / 2, SLAB.z / 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setIndex(index);
  return geometry;
}
