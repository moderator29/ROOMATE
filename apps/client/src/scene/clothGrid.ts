/**
 * Fitted cloth as something to ask questions of: how far a point is from it,
 * on which side, whether at its open edge, and whether there is cloth over
 * it. Plain numbers, so the tool and the game share it (`liftedFit.ts`).
 */

export interface Surface {
  readonly position: ArrayLike<number>;
  readonly index: ArrayLike<number>;
}

/** The cloth's triangles in a grid of boxes, so a point asks only the ones near it. */
export class ClothGrid {
  /** After `nearest`: how far the nearest cloth is, or Infinity if none is in reach. */
  distance = Infinity;
  /** After `nearest`: positive when the point is outside the cloth, along its face. */
  side = 0;
  /** After `nearest`: whether the nearest cloth is its open edge: a cuff, a hem, a collar. */
  rim = false;
  /** After `nearest`: the place on the cloth, and the way its face looks there. */
  readonly at: [number, number, number] = [0, 0, 0];
  readonly face: [number, number, number] = [0, 0, 0];

  private readonly cells = new Map<number, number[]>();
  private readonly seen: Int32Array;
  private stamp = 0;
  private readonly lo: [number, number, number] = [Infinity, Infinity, Infinity];
  private readonly hi: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  /** Nine numbers a triangle: its three corners, read once. */
  private readonly corners: Float32Array;
  /** Three entries a triangle, 1 where the corner is on an open edge; null when corners are not asked. */
  private readonly rimCorner: Uint8Array | null;

  constructor(
    cloth: Surface,
    private readonly rimEdge: ArrayLike<number>,
    private readonly cell: number,
    private readonly reach: number,
    /** Count a corner of an open edge as the edge, whichever triangle it is reached by. */
    cornersToo = false,
  ) {
    const count = cloth.index.length / 3;
    this.seen = new Int32Array(count).fill(-1);
    this.corners = new Float32Array(count * 9);
    for (let i = 0; i < count * 3; i += 1) {
      const v = cloth.index[i] ?? 0;
      for (let axis = 0; axis < 3; axis += 1)
        this.corners[i * 3 + axis] = cloth.position[v * 3 + axis] ?? 0;
    }
    this.rimCorner = cornersToo ? this.cornersOnRim(count) : null;
    const from = [0, 0, 0];
    const to = [0, 0, 0];
    for (let t = 0; t < count; t += 1) {
      for (let axis = 0; axis < 3; axis += 1) {
        const a = this.corners[t * 9 + axis] ?? 0;
        const b = this.corners[t * 9 + 3 + axis] ?? 0;
        const c = this.corners[t * 9 + 6 + axis] ?? 0;
        const min = Math.min(a, b, c);
        const max = Math.max(a, b, c);
        from[axis] = Math.floor(min / cell);
        to[axis] = Math.floor(max / cell);
        this.lo[axis as 0 | 1 | 2] = Math.min(this.lo[axis as 0 | 1 | 2], min);
        this.hi[axis as 0 | 1 | 2] = Math.max(this.hi[axis as 0 | 1 | 2], max);
      }
      for (let x = from[0] ?? 0; x <= (to[0] ?? 0); x += 1)
        for (let y = from[1] ?? 0; y <= (to[1] ?? 0); y += 1)
          for (let z = from[2] ?? 0; z <= (to[2] ?? 0); z += 1) {
            const key = ClothGrid.key(x, y, z);
            const list = this.cells.get(key);
            if (list === undefined) this.cells.set(key, [t]);
            else list.push(t);
          }
    }
  }

  private static key(x: number, y: number, z: number): number {
    return (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  }

  /** The nearest cloth within reach of the point: shells of boxes outward until one answers. */
  nearest(px: number, py: number, pz: number): void {
    this.distance = Infinity;
    const { lo, hi, reach, cell } = this;
    if (
      px < lo[0] - reach ||
      px > hi[0] + reach ||
      py < lo[1] - reach ||
      py > hi[1] + reach ||
      pz < lo[2] - reach ||
      pz > hi[2] + reach
    )
      return;
    this.stamp += 1;
    const cx = Math.floor(px / cell);
    const cy = Math.floor(py / cell);
    const cz = Math.floor(pz / cell);
    const shells = Math.ceil(reach / cell);
    for (let ring = 0; ring <= shells; ring += 1) {
      /* Anything in a later shell is at least this far off. */
      if (this.distance <= (ring - 1) * cell) break;
      for (let x = cx - ring; x <= cx + ring; x += 1)
        for (let y = cy - ring; y <= cy + ring; y += 1) {
          const edge = Math.abs(x - cx) === ring || Math.abs(y - cy) === ring;
          const step = edge ? 1 : 2 * ring;
          for (let z = cz - ring; z <= cz + ring; z += step || 1) {
            const list = this.cells.get(ClothGrid.key(x, y, z));
            if (list === undefined) continue;
            for (const t of list) {
              if (this.seen[t] === this.stamp) continue;
              this.seen[t] = this.stamp;
              this.closest(t, px, py, pz);
            }
          }
        }
    }
    if (this.distance > reach) this.distance = Infinity;
  }

  /**
   * Whether a ray from a point meets the cloth within `far`: is there cloth
   * over it, looking out from the body? Walks the boxes the ray crosses.
   */
  hits(
    px: number,
    py: number,
    pz: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
  ): boolean {
    this.stamp += 1;
    const steps = Math.ceil(far / (this.cell / 2));
    for (let step = 0; step <= steps; step += 1) {
      const at = (step / steps) * far;
      const list = this.cells.get(
        ClothGrid.key(
          Math.floor((px + dx * at) / this.cell),
          Math.floor((py + dy * at) / this.cell),
          Math.floor((pz + dz * at) / this.cell),
        ),
      );
      if (list === undefined) continue;
      for (const t of list) {
        if (this.seen[t] === this.stamp) continue;
        this.seen[t] = this.stamp;
        if (this.crosses(t, px, py, pz, dx, dy, dz, far)) return true;
      }
    }
    return false;
  }

  /** Whether the ray crosses one triangle within `far` (Moller and Trumbore), from either side. */
  private crosses(
    t: number,
    px: number,
    py: number,
    pz: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
  ): boolean {
    const c = this.corners;
    const o = t * 9;
    const ax = c[o] ?? 0;
    const ay = c[o + 1] ?? 0;
    const az = c[o + 2] ?? 0;
    const e1x = (c[o + 3] ?? 0) - ax;
    const e1y = (c[o + 4] ?? 0) - ay;
    const e1z = (c[o + 5] ?? 0) - az;
    const e2x = (c[o + 6] ?? 0) - ax;
    const e2y = (c[o + 7] ?? 0) - ay;
    const e2z = (c[o + 8] ?? 0) - az;
    const hx = dy * e2z - dz * e2y;
    const hy = dz * e2x - dx * e2z;
    const hz = dx * e2y - dy * e2x;
    const det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-12) return false;
    const sx = px - ax;
    const sy = py - ay;
    const sz = pz - az;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) return false;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < 0 || u + v > 1) return false;
    const along = (e2x * qx + e2y * qy + e2z * qz) / det;
    return along >= 0 && along <= far;
  }

  /** Which corners lie on an open edge: a triangle beside the edge can touch it by a corner alone. */
  private cornersOnRim(count: number): Uint8Array {
    const place = (i: number): string =>
      [0, 1, 2].map((axis) => (this.corners[i * 3 + axis] ?? 0).toFixed(4)).join();
    const on = new Set<string>();
    for (let t = 0; t < count; t += 1)
      for (let e = 0; e < 3; e += 1) {
        if (this.rimEdge[t * 3 + e] !== 1) continue;
        on.add(place(t * 3 + e));
        on.add(place(t * 3 + ((e + 1) % 3)));
      }
    return Uint8Array.from({ length: count * 3 }, (_, i) => (on.has(place(i)) ? 1 : 0));
  }

  /** Closest point on one triangle, noting when it lands on an open edge. */
  private closest(t: number, px: number, py: number, pz: number): void {
    const c = this.corners;
    const o = t * 9;
    const ax = c[o] ?? 0;
    const ay = c[o + 1] ?? 0;
    const az = c[o + 2] ?? 0;
    const abx = (c[o + 3] ?? 0) - ax;
    const aby = (c[o + 4] ?? 0) - ay;
    const abz = (c[o + 5] ?? 0) - az;
    const acx = (c[o + 6] ?? 0) - ax;
    const acy = (c[o + 7] ?? 0) - ay;
    const acz = (c[o + 8] ?? 0) - az;
    const apx = px - ax;
    const apy = py - ay;
    const apz = pz - az;
    const d00 = abx * abx + aby * aby + abz * abz;
    const d01 = abx * acx + aby * acy + abz * acz;
    const d11 = acx * acx + acy * acy + acz * acz;
    const d20 = apx * abx + apy * aby + apz * abz;
    const d21 = apx * acx + apy * acy + apz * acz;
    const denom = d00 * d11 - d01 * d01;
    if (denom < 1e-14) return;
    let v = (d11 * d20 - d01 * d21) / denom;
    let w = (d00 * d21 - d01 * d20) / denom;
    /* Outside the triangle the nearest point is on an edge: 0 is a-b, 1 is b-c, 2 is c-a. */
    let edge = -1;
    if (v < 0 || w < 0 || v + w > 1) {
      let nearest = Infinity;
      /* a-b */
      let s = Math.min(1, Math.max(0, d20 / d00));
      let qx = abx * s - apx;
      let qy = aby * s - apy;
      let qz = abz * s - apz;
      let d = qx * qx + qy * qy + qz * qz;
      nearest = d;
      edge = 0;
      let bv = s;
      let bw = 0;
      /* c-a, measured from a */
      s = Math.min(1, Math.max(0, d21 / d11));
      qx = acx * s - apx;
      qy = acy * s - apy;
      qz = acz * s - apz;
      d = qx * qx + qy * qy + qz * qz;
      if (d < nearest) {
        nearest = d;
        edge = 2;
        bv = 0;
        bw = s;
      }
      /* b-c */
      const bcx = acx - abx;
      const bcy = acy - aby;
      const bcz = acz - abz;
      const bpx = apx - abx;
      const bpy = apy - aby;
      const bpz = apz - abz;
      s = Math.min(
        1,
        Math.max(0, (bpx * bcx + bpy * bcy + bpz * bcz) / (bcx * bcx + bcy * bcy + bcz * bcz)),
      );
      qx = bcx * s - bpx;
      qy = bcy * s - bpy;
      qz = bcz * s - bpz;
      d = qx * qx + qy * qy + qz * qz;
      if (d < nearest) {
        edge = 1;
        bv = 1 - s;
        bw = s;
      }
      v = bv;
      w = bw;
    }
    const qx = apx - (abx * v + acx * w);
    const qy = apy - (aby * v + acy * w);
    const qz = apz - (abz * v + acz * w);
    const distance = Math.sqrt(qx * qx + qy * qy + qz * qz);
    if (distance >= this.distance) return;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    this.distance = distance;
    this.side = (qx * nx + qy * ny + qz * nz) / long;
    this.at[0] = px - qx;
    this.at[1] = py - qy;
    this.at[2] = pz - qz;
    this.face[0] = nx / long;
    this.face[1] = ny / long;
    this.face[2] = nz / long;
    this.rim = edge >= 0 && (this.rimEdge[t * 3 + edge] ?? 0) === 1;
    if (this.rim || this.rimCorner === null || edge < 0) return;
    const corner = v === 0 && w === 0 ? 0 : v === 1 ? 1 : w === 1 ? 2 : -1;
    this.rim = corner >= 0 && this.rimCorner[t * 3 + corner] === 1;
  }
}

/** For every vertex, the first vertex at the same place: UV seams split a welded surface. */
export function weld(position: ArrayLike<number>): Uint32Array {
  const first = new Map<string, number>();
  const welded = new Uint32Array(position.length / 3);
  for (let v = 0; v < welded.length; v += 1) {
    const at = `${(position[v * 3] ?? 0).toFixed(4)},${(position[v * 3 + 1] ?? 0).toFixed(4)},${(position[v * 3 + 2] ?? 0).toFixed(4)}`;
    const known = first.get(at);
    if (known === undefined) first.set(at, v);
    welded[v] = known ?? v;
  }
  return welded;
}

/** One entry for each triangle edge (three a triangle): 1 where no other triangle shares it. */
export function openEdges(
  position: ArrayLike<number>,
  index: ArrayLike<number>,
): Uint8Array<ArrayBuffer> {
  const welded = weld(position);
  const uses = new Map<number, number>();
  const size = welded.length;
  const edgeKey = (t: number, e: number): number => {
    const a = welded[index[t * 3 + e] ?? 0] ?? 0;
    const b = welded[index[t * 3 + ((e + 1) % 3)] ?? 0] ?? 0;
    return Math.min(a, b) * size + Math.max(a, b);
  };
  const count = index.length / 3;
  for (let t = 0; t < count; t += 1)
    for (let e = 0; e < 3; e += 1) uses.set(edgeKey(t, e), (uses.get(edgeKey(t, e)) ?? 0) + 1);
  const out = new Uint8Array(index.length);
  for (let t = 0; t < count; t += 1)
    for (let e = 0; e < 3; e += 1) out[t * 3 + e] = uses.get(edgeKey(t, e)) === 1 ? 1 : 0;
  return out;
}
