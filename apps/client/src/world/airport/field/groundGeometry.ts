/**
 * Flat pieces of ground as geometry: rectangles and ribbons lying at a
 * height, with UVs in metres so a surface set tiles at its real size.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Point } from '@roomate/sim';
import type { Patch, Ribbon } from './fieldLayout.ts';

function flat(positions: number[], uvs: number[], index: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  g.setAttribute('normal', new BufferAttribute(normals, 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(index);
  return g;
}

/** A rectangle on the ground, optionally turned about its centre (radians). */
export function patchGeometry(patch: Patch, y: number, turn = 0): BufferGeometry {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const [ax, az] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    const lx = (ax * patch.width) / 2;
    const lz = (az * patch.depth) / 2;
    const x = patch.x + lx * c + lz * s;
    const z = patch.z - lx * s + lz * c;
    positions.push(x, y, z);
    uvs.push(x, z);
  }
  /* Counter-clockwise seen from above. */
  return flat(positions, uvs, [0, 3, 2, 0, 2, 1]);
}

/** A strip of a width along a polyline. */
export function ribbonGeometry(ribbon: Ribbon, y: number): BufferGeometry {
  const pts = ribbon.points;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  let along = 0;
  pts.forEach((p, i) => {
    const prev: Point = pts[Math.max(0, i - 1)] ?? p;
    const next: Point = pts[Math.min(pts.length - 1, i + 1)] ?? p;
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    if (i > 0) {
      const before = pts[i - 1] ?? p;
      along += Math.hypot(p.x - before.x, p.z - before.z);
    }
    const h = ribbon.width / 2;
    positions.push(p.x + nx * h, y, p.z + nz * h, p.x - nx * h, y, p.z - nz * h);
    uvs.push(along, h, along, -h);
    if (i > 0) {
      const a = (i - 1) * 2;
      const b = i * 2;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  });
  const g = flat(positions, uvs, index);
  /* Whichever way the line runs, face up. */
  const tri = g.index?.array;
  if (tri !== undefined && tri.length >= 3) {
    const p = g.getAttribute('position');
    const i0 = tri[0] ?? 0;
    const i1 = tri[1] ?? 0;
    const i2 = tri[2] ?? 0;
    const ux = p.getX(i1) - p.getX(i0);
    const uz = p.getZ(i1) - p.getZ(i0);
    const vx = p.getX(i2) - p.getX(i0);
    const vz = p.getZ(i2) - p.getZ(i0);
    /* The y of the cross product: up is negative of this for x-z with y up. */
    if (uz * vx - ux * vz < 0) {
      const flipped = Array.from(tri);
      for (let k = 0; k < flipped.length; k += 3) {
        const t = flipped[k + 1] ?? 0;
        flipped[k + 1] = flipped[k + 2] ?? 0;
        flipped[k + 2] = t;
      }
      g.setIndex(flipped);
    }
  }
  return g;
}

/** Many flat pieces as one geometry. */
export function mergeFlat(parts: readonly BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries([...parts], false);
  for (const part of parts) part.dispose();
  return merged;
}
