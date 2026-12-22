/**
 * A block with a worn edge on the one face anybody sees. A rounded box is
 * 108 triangles and most of them face a wall; this is ten, or twenty with
 * its plain sides and back.
 */

import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

type Corner = readonly [number, number, number];

/**
 * `w` by `h` by `d`, its front looking along +z with `edge` metres worn off.
 * `front` alone leaves the sides and the back out, for a block set in a wall.
 */
export function facedBox(
  w: number,
  h: number,
  d: number,
  edge: number,
  part: 'front' | 'whole' = 'whole',
): BufferGeometry {
  const x = w / 2;
  const y = h / 2;
  const z = d / 2;
  const [a, b, c] = [x - edge, y - edge, z - edge];
  const at: number[] = [];
  const quad = (p: Corner, q: Corner, r: Corner, s: Corner): void => {
    at.push(...p, ...q, ...r, ...p, ...r, ...s);
  };
  quad([-a, -b, z], [a, -b, z], [a, b, z], [-a, b, z]);
  quad([-x, -y, c], [x, -y, c], [a, -b, z], [-a, -b, z]);
  quad([-a, b, z], [a, b, z], [x, y, c], [-x, y, c]);
  quad([a, -b, z], [x, -y, c], [x, y, c], [a, b, z]);
  quad([-x, -y, c], [-a, -b, z], [-a, b, z], [-x, y, c]);
  if (part === 'whole') {
    quad([x, -y, c], [x, -y, -z], [x, y, -z], [x, y, c]);
    quad([-x, -y, -z], [-x, -y, c], [-x, y, c], [-x, y, -z]);
    quad([-x, y, c], [x, y, c], [x, y, -z], [-x, y, -z]);
    quad([-x, -y, -z], [x, -y, -z], [x, -y, c], [-x, -y, c]);
    quad([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  shape.computeVertexNormals();
  /* Laid the way a box lays them: each face across its own two sides. */
  const uv = new Float32Array((at.length / 3) * 2);
  const normal = shape.getAttribute('normal');
  const n = new Vector3();
  for (let i = 0; i < normal.count; i += 1) {
    n.fromBufferAttribute(normal, i);
    const [px, py, pz] = [at[i * 3] ?? 0, at[i * 3 + 1] ?? 0, at[i * 3 + 2] ?? 0];
    const side = Math.abs(n.x) > 0.8;
    const lid = Math.abs(n.y) > 0.8;
    uv[i * 2] = side ? pz / d + 0.5 : px / w + 0.5;
    uv[i * 2 + 1] = lid ? pz / d + 0.5 : py / h + 0.5;
  }
  shape.setAttribute('uv', new BufferAttribute(uv, 2));
  return shape;
}
