/** For tests: the ground a street really draws, read off its triangles and slabs. */

import type { BufferGeometry } from 'three';
import type { KitInstance } from '@roomate/world';
import { buildRoadGeometry } from './buildRoad.ts';
import type { RoadLayout } from './layout.ts';

/** The top of whatever is drawn at a point, or null where nothing is. */
export function drawnTop(
  layout: RoadLayout,
  slabs: readonly KitInstance[] = [],
): (x: number, z: number) => number | null {
  const parts = buildRoadGeometry(layout);
  const cells = new Map<string, number[][]>();
  const shown: readonly BufferGeometry[] = [
    ...(parts.asphalt ?? []),
    ...(parts.gutter ?? []),
    ...(parts.kerb ?? []),
    ...(parts.paving ?? []),
    ...(parts.tactile ?? []),
    ...(parts.verge ?? []),
  ];
  for (const geometry of shown) {
    const at = geometry.getAttribute('position');
    const index = geometry.getIndex();
    const count = index === null ? at.count : index.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const t: number[] = [];
      for (let c = 0; c < 3; c += 1) {
        const v = index === null ? i + c : index.getX(i + c);
        t.push(at.getX(v), at.getY(v), at.getZ(v));
      }
      const [ax = 0, , az = 0, bx = 0, , bz = 0, cx = 0, , cz = 0] = t;
      for (let gx = Math.floor(Math.min(ax, bx, cx)); gx <= Math.max(ax, bx, cx); gx += 1) {
        for (let gz = Math.floor(Math.min(az, bz, cz)); gz <= Math.max(az, bz, cz); gz += 1) {
          const key = `${String(gx)}:${String(gz)}`;
          const list = cells.get(key);
          if (list === undefined) cells.set(key, [t]);
          else list.push(t);
        }
      }
    }
  }
  return (x, z) => {
    let top: number | null = null;
    for (const s of slabs) {
      if (Math.abs(x - s.x) > s.sx / 2 || Math.abs(z - s.z) > s.sz / 2) continue;
      top = Math.max(top ?? -Infinity, s.y + s.sy / 2);
    }
    for (const t of cells.get(`${String(Math.floor(x))}:${String(Math.floor(z))}`) ?? []) {
      const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] = t;
      const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const y = u * ay + v * by + (1 - u - v) * cy;
      if (top === null || y > top) top = y;
    }
    return top;
  };
}
