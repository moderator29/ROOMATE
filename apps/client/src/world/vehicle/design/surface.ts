/**
 * Finding the skin of a body: where a ray from outside first touches it.
 *
 * Lamps, grilles, plates, shut lines, handles and mirrors are all placed by
 * shooting at the finished body, so they sit on it exactly whatever its
 * curves do. three's own raycaster walks every triangle for every ray; a
 * body is a few thousand triangles and a car takes a few thousand rays, so
 * the triangles are kept in bins along the car and each ray is tried only
 * against the bins it can reach.
 */

import { type BufferGeometry, Ray, Vector3 } from 'three';

export interface Hit {
  readonly point: Vector3;
  /** The face's normal, turned to face the ray. */
  readonly normal: Vector3;
}

/** Bin width along the car. */
const BIN_M = 0.2;

export class Surface {
  private readonly triangles: Float32Array;
  private readonly bins = new Map<number, number[]>();
  private readonly ends: { readonly front: number[]; readonly rear: number[] };
  private readonly ray = new Ray();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly c = new Vector3();
  private readonly out = new Vector3();

  constructor(geometries: readonly BufferGeometry[], noseZ: number) {
    const coords: number[] = [];
    for (const geometry of geometries) {
      const position = geometry.getAttribute('position');
      const index = geometry.getIndex();
      const count = index === null ? position.count : index.count;
      for (let i = 0; i < count; i += 1) {
        const v = index === null ? i : index.getX(i);
        coords.push(position.getX(v), position.getY(v), position.getZ(v));
      }
    }
    this.triangles = new Float32Array(coords);
    const front: number[] = [];
    const rear: number[] = [];
    for (let t = 0; t < this.triangles.length / 9; t += 1) {
      const zs = [this.z(t, 0), this.z(t, 1), this.z(t, 2)];
      const lo = Math.min(...zs);
      const hi = Math.max(...zs);
      for (let bin = Math.floor(lo / BIN_M); bin <= Math.floor(hi / BIN_M); bin += 1) {
        const list = this.bins.get(bin);
        if (list === undefined) this.bins.set(bin, [t]);
        else list.push(t);
      }
      if (hi > noseZ - 1.1) front.push(t);
      if (lo < -noseZ + 1.1) rear.push(t);
    }
    this.ends = { front, rear };
  }

  private z(t: number, corner: number): number {
    return this.triangles[t * 9 + corner * 3 + 2] ?? 0;
  }

  /**
   * The first touch of a ray from `origin` along `dir` (unit length). Rays
   * along the car say which end they are aimed at; any other ray is tried
   * only against the triangles near its own station.
   */
  cast(origin: Vector3, dir: Vector3, end: 'front' | 'rear' | null = null): Hit | null {
    const candidates =
      end === null ? (this.bins.get(Math.floor(origin.z / BIN_M)) ?? []) : this.ends[end];
    this.ray.set(origin, dir);
    let best = Infinity;
    let bestT = -1;
    const t9 = this.triangles;
    for (const t of candidates) {
      const o = t * 9;
      this.a.set(t9[o] ?? 0, t9[o + 1] ?? 0, t9[o + 2] ?? 0);
      this.b.set(t9[o + 3] ?? 0, t9[o + 4] ?? 0, t9[o + 5] ?? 0);
      this.c.set(t9[o + 6] ?? 0, t9[o + 7] ?? 0, t9[o + 8] ?? 0);
      const hit = this.ray.intersectTriangle(this.a, this.b, this.c, false, this.out);
      if (hit === null) continue;
      const d = hit.distanceToSquared(origin);
      if (d < best) {
        best = d;
        bestT = t;
      }
    }
    if (bestT < 0) return null;
    const o = bestT * 9;
    this.a.set(t9[o] ?? 0, t9[o + 1] ?? 0, t9[o + 2] ?? 0);
    this.b.set(t9[o + 3] ?? 0, t9[o + 4] ?? 0, t9[o + 5] ?? 0);
    this.c.set(t9[o + 6] ?? 0, t9[o + 7] ?? 0, t9[o + 8] ?? 0);
    const normal = new Vector3()
      .subVectors(this.b, this.a)
      .cross(new Vector3().subVectors(this.c, this.a))
      .normalize();
    if (normal.dot(dir) > 0) normal.negate();
    const point = origin.clone().addScaledVector(dir, Math.sqrt(best));
    return { point, normal };
  }
}
