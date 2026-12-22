/**
 * Fitting a lifted garment to whoever wears it.
 *
 * A lifted garment (`tools/garments`) is cloth taken off one of the cast,
 * still skinned to the 28 joints every raccoon has. Two things turn it into
 * a garment on somebody else, and both are worked out here from numbers
 * alone, so the tool and the game share one answer and it is tested without
 * a renderer.
 *
 * 1. **The fit.** Each joint of the wearer stands somewhere a little
 *    different from the same joint of the raccoon the cloth came off. Every
 *    vertex is carried from the one skeleton to the other by the joints that
 *    move it: to the wearer's joint, turned to lie along the wearer's bone,
 *    and let out or taken up along that bone where a limb is longer or
 *    shorter. Nothing is made wider or narrower, and the wearer is untouched.
 * 2. **The cover.** The body under cloth is not drawn. A triangle of the
 *    wearer is hidden when the cloth is the nearest thing to it and it lies
 *    inside the cloth or just through it. So nothing pokes through, and the
 *    cloth is never blown up to clear a body.
 */

/** The bone a joint's vertices lie along: the joint it points at. */
const POINTS_AT: Readonly<Record<string, string>> = {
  Hips: 'Spine',
  Spine: 'Spine1',
  Spine1: 'Spine2',
  Spine2: 'Neck',
  Neck: 'Head',
  LeftShoulder: 'LeftArm',
  LeftArm: 'LeftForeArm',
  LeftForeArm: 'LeftHand',
  LeftHand: 'LeftHandMiddle4',
  RightShoulder: 'RightArm',
  RightArm: 'RightForeArm',
  RightForeArm: 'RightHand',
  RightHand: 'RightHandMiddle4',
  LeftUpLeg: 'LeftLeg',
  LeftLeg: 'LeftFoot',
  LeftFoot: 'LeftToeBase',
  LeftToeBase: 'LeftToe_End',
  RightUpLeg: 'RightLeg',
  RightLeg: 'RightFoot',
  RightFoot: 'RightToeBase',
  RightToeBase: 'RightToe_End',
};

/** Joints whose bone length the cloth follows. A foot or a hand keeps its own size. */
const TAILORED = new Set([
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'LeftArm',
  'LeftForeArm',
  'RightArm',
  'RightForeArm',
  'LeftUpLeg',
  'LeftLeg',
  'RightUpLeg',
  'RightLeg',
]);

export interface FitSkeleton {
  /** Joint names without any rig prefix. */
  readonly joints: readonly string[];
  /** Where each joint stands at bind, in the mesh's own space: three numbers a joint. */
  readonly jointPosition: ArrayLike<number>;
}

function jointAt(skeleton: FitSkeleton, name: string): [number, number, number] | null {
  const joint = skeleton.joints.indexOf(name);
  if (joint < 0) return null;
  return [
    skeleton.jointPosition[joint * 3] ?? 0,
    skeleton.jointPosition[joint * 3 + 1] ?? 0,
    skeleton.jointPosition[joint * 3 + 2] ?? 0,
  ];
}

/** Rows of a 3x3 times rows of a 3x3. */
function times(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      let sum = 0;
      for (let i = 0; i < 3; i += 1) sum += (a[row * 3 + i] ?? 0) * (b[i * 3 + col] ?? 0);
      out.push(sum);
    }
  }
  return out;
}

/**
 * The turn and stretch that lays the bone `u` along the bone `v`: the
 * shortest turn (no roll about the bone), after letting the cloth out or
 * taking it up along the bone by `tailor` of the difference in length.
 */
function alongBone(u: readonly number[], v: readonly number[], tailor: boolean): number[] {
  const lu = Math.hypot(u[0] ?? 0, u[1] ?? 0, u[2] ?? 0);
  const lv = Math.hypot(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0);
  if (lu < 1e-6 || lv < 1e-6) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const ux = (u[0] ?? 0) / lu;
  const uy = (u[1] ?? 0) / lu;
  const uz = (u[2] ?? 0) / lu;
  const vx = (v[0] ?? 0) / lv;
  const vy = (v[1] ?? 0) / lv;
  const vz = (v[2] ?? 0) / lv;
  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;
  const dot = ux * vx + uy * vy + uz * vz;
  const k = 1 / (1 + Math.max(dot, -0.999));
  const turn = [
    dot + cx * cx * k,
    cx * cy * k - cz,
    cx * cz * k + cy,
    cy * cx * k + cz,
    dot + cy * cy * k,
    cy * cz * k - cx,
    cz * cx * k - cy,
    cz * cy * k + cx,
    dot + cz * cz * k,
  ];
  const s = tailor ? lv / lu - 1 : 0;
  const stretch = [
    1 + s * ux * ux,
    s * ux * uy,
    s * ux * uz,
    s * uy * ux,
    1 + s * uy * uy,
    s * uy * uz,
    s * uz * ux,
    s * uz * uy,
    1 + s * uz * uz,
  ];
  return times(turn, stretch);
}

/**
 * For each joint of the cloth's skeleton, the 3x4 that carries a point from
 * the raccoon the cloth came off to the wearer: twelve numbers a joint, three
 * rows of turn-and-stretch with the shift at the end of each.
 */
export function carry(from: FitSkeleton, to: FitSkeleton): Float64Array {
  const out = new Float64Array(from.joints.length * 12);
  from.joints.forEach((name, joint) => {
    const a = jointAt(from, name) ?? [0, 0, 0];
    const b = jointAt(to, name) ?? a;
    const child = POINTS_AT[name];
    const a2 = child === undefined ? null : jointAt(from, child);
    const b2 = child === undefined ? null : jointAt(to, child);
    const m =
      a2 === null || b2 === null
        ? [1, 0, 0, 0, 1, 0, 0, 0, 1]
        : alongBone(
            [a2[0] - a[0], a2[1] - a[1], a2[2] - a[2]],
            [b2[0] - b[0], b2[1] - b[1], b2[2] - b[2]],
            TAILORED.has(name),
          );
    for (let row = 0; row < 3; row += 1) {
      const m0 = m[row * 3] ?? 0;
      const m1 = m[row * 3 + 1] ?? 0;
      const m2 = m[row * 3 + 2] ?? 0;
      out[joint * 12 + row * 4] = m0;
      out[joint * 12 + row * 4 + 1] = m1;
      out[joint * 12 + row * 4 + 2] = m2;
      out[joint * 12 + row * 4 + 3] = (b[row] ?? 0) - (m0 * a[0] + m1 * a[1] + m2 * a[2]);
    }
  });
  return out;
}

export interface ClothSkin {
  readonly position: ArrayLike<number>;
  readonly normal: ArrayLike<number>;
  /** Four joint indices a vertex, into the cloth's own joint list. */
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
}

/** The cloth's vertices and normals where they sit on the wearer at bind. */
export function fitted(
  cloth: ClothSkin,
  carried: Float64Array,
): { position: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer> } {
  const count = cloth.position.length / 3;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const m = new Float64Array(12);
  for (let v = 0; v < count; v += 1) {
    m.fill(0);
    let total = 0;
    for (let k = 0; k < 4; k += 1) {
      const weight = cloth.skinWeight[v * 4 + k] ?? 0;
      if (weight <= 0) continue;
      const joint = cloth.skinIndex[v * 4 + k] ?? 0;
      total += weight;
      for (let i = 0; i < 12; i += 1) m[i] = (m[i] ?? 0) + weight * (carried[joint * 12 + i] ?? 0);
    }
    const scale = total > 0 ? 1 / total : 0;
    const x = cloth.position[v * 3] ?? 0;
    const y = cloth.position[v * 3 + 1] ?? 0;
    const z = cloth.position[v * 3 + 2] ?? 0;
    const nx = cloth.normal[v * 3] ?? 0;
    const ny = cloth.normal[v * 3 + 1] ?? 0;
    const nz = cloth.normal[v * 3 + 2] ?? 0;
    let length = 0;
    for (let row = 0; row < 3; row += 1) {
      const m0 = (m[row * 4] ?? 0) * scale;
      const m1 = (m[row * 4 + 1] ?? 0) * scale;
      const m2 = (m[row * 4 + 2] ?? 0) * scale;
      position[v * 3 + row] = m0 * x + m1 * y + m2 * z + (m[row * 4 + 3] ?? 0) * scale;
      const n = m0 * nx + m1 * ny + m2 * nz;
      normal[v * 3 + row] = n;
      length += n * n;
    }
    length = Math.sqrt(length) || 1;
    for (let row = 0; row < 3; row += 1) normal[v * 3 + row] = (normal[v * 3 + row] ?? 0) / length;
  }
  return { position, normal };
}

export interface CoverRule {
  /** How far through the cloth a body may stand and still be hidden rather than poke out. */
  readonly through: number;
  /**
   * How far through it may stand and be hidden when it is an island: a bulge
   * of the wearer's own jumper with covered body all round it. A tail is not
   * an island, because it runs on out into the open.
   */
  readonly island: number;
  /** How far through a sleeve or a trouser leg: nothing but the limb is in there. */
  readonly limb: number;
  /** How deep under the cloth is still under it. */
  readonly under: number;
}

/** In the cast's bind space, where a raccoon stands two units tall. */
export const COVER: CoverRule = { through: 0.045, island: 0.16, limb: 0.16, under: 0.24 };

/** Joints that are a limb inside a sleeve or a trouser leg. */
const LIMBS = new Set([
  'LeftArm',
  'LeftForeArm',
  'RightArm',
  'RightForeArm',
  'LeftUpLeg',
  'LeftLeg',
  'RightUpLeg',
  'RightLeg',
]);

export interface Surface {
  readonly position: ArrayLike<number>;
  readonly index: ArrayLike<number>;
}

export interface SkinnedSurface extends Surface {
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
  readonly joints: readonly string[];
}

/** The cloth's triangles in a grid of boxes, so a point asks only the ones near it. */
class ClothGrid {
  /** After `nearest`: how far the nearest cloth is, or Infinity if none is in reach. */
  distance = Infinity;
  /** After `nearest`: positive when the point is outside the cloth, along its face. */
  side = 0;
  /** After `nearest`: whether the nearest cloth is its open edge: a cuff, a hem, a collar. */
  rim = false;

  private readonly cells = new Map<number, number[]>();
  private readonly seen: Int32Array;
  private stamp = 0;
  private readonly lo: [number, number, number] = [Infinity, Infinity, Infinity];
  private readonly hi: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  /** Nine numbers a triangle: its three corners, read once. */
  private readonly corners: Float32Array;

  constructor(
    cloth: Surface,
    private readonly rimEdge: ArrayLike<number>,
    private readonly cell: number,
    private readonly reach: number,
  ) {
    const count = cloth.index.length / 3;
    this.seen = new Int32Array(count).fill(-1);
    this.corners = new Float32Array(count * 9);
    for (let i = 0; i < count * 3; i += 1) {
      const v = cloth.index[i] ?? 0;
      for (let axis = 0; axis < 3; axis += 1)
        this.corners[i * 3 + axis] = cloth.position[v * 3 + axis] ?? 0;
    }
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
    this.distance = distance;
    this.side = (qx * nx + qy * ny + qz * nz) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    this.rim = edge >= 0 && (this.rimEdge[t * 3 + edge] ?? 0) === 1;
  }
}

/** For every vertex, the first vertex at the same place: UV seams split a welded surface. */
function weld(position: ArrayLike<number>): Uint32Array {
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

/** Whether the joint that moves most of each triangle is a limb. */
function onLimb(body: SkinnedSurface): Uint8Array {
  const limb = body.joints.map((name) => LIMBS.has(name));
  const count = body.index.length / 3;
  const out = new Uint8Array(count);
  const sum = new Float32Array(body.joints.length);
  for (let t = 0; t < count; t += 1) {
    sum.fill(0);
    for (let k = 0; k < 3; k += 1) {
      const v = body.index[t * 3 + k] ?? 0;
      for (let j = 0; j < 4; j += 1) {
        const joint = body.skinIndex[v * 4 + j] ?? 0;
        sum[joint] = (sum[joint] ?? 0) + (body.skinWeight[v * 4 + j] ?? 0);
      }
    }
    let lead = 0;
    for (let j = 1; j < sum.length; j += 1) if ((sum[j] ?? 0) > (sum[lead] ?? 0)) lead = j;
    out[t] = limb[lead] === true ? 1 : 0;
  }
  return out;
}

const SHOWN = 0;
const HIDDEN = 1;
const MAYBE = 2;

/**
 * One entry for each of the body's triangles: 1 where the cloth covers it.
 *
 * `cloth` is the fitted cloth; `rimEdge` is one entry for each of its
 * triangle edges (three a triangle), 1 where that edge is open (`openEdges`).
 */
export function covered(
  body: SkinnedSurface,
  cloth: Surface,
  rimEdge: ArrayLike<number>,
  rule: CoverRule = COVER,
): Uint8Array<ArrayBuffer> {
  const reach = Math.max(rule.through, rule.island, rule.limb, rule.under);
  const grid = new ClothGrid(cloth, rimEdge, 0.04, reach);
  const limb = onLimb(body);
  const count = body.index.length / 3;
  const out = new Uint8Array(count);
  for (let t = 0; t < count; t += 1) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = 0; k < 3; k += 1) {
      const v = body.index[t * 3 + k] ?? 0;
      x += (body.position[v * 3] ?? 0) / 3;
      y += (body.position[v * 3 + 1] ?? 0) / 3;
      z += (body.position[v * 3 + 2] ?? 0) / 3;
    }
    grid.nearest(x, y, z);
    if (grid.distance === Infinity || grid.rim) continue;
    if (grid.side < 0) out[t] = grid.distance <= rule.under ? HIDDEN : SHOWN;
    else if (grid.distance <= (limb[t] === 1 ? rule.limb : rule.through)) out[t] = HIDDEN;
    else if (grid.distance <= rule.island) out[t] = MAYBE;
  }

  /*
   * What stands a little through the cloth is hidden unless it runs on out
   * into the open: walk from every shown triangle through the maybes.
   */
  const welded = weld(body.position);
  const edges = new Map<number, number[]>();
  const size = welded.length;
  const edgeKey = (t: number, e: number): number => {
    const a = welded[body.index[t * 3 + e] ?? 0] ?? 0;
    const b = welded[body.index[t * 3 + ((e + 1) % 3)] ?? 0] ?? 0;
    return Math.min(a, b) * size + Math.max(a, b);
  };
  for (let t = 0; t < count; t += 1) {
    if (out[t] === HIDDEN) continue;
    for (let e = 0; e < 3; e += 1) {
      const key = edgeKey(t, e);
      const list = edges.get(key);
      if (list === undefined) edges.set(key, [t]);
      else list.push(t);
    }
  }
  const stack: number[] = [];
  for (let t = 0; t < count; t += 1) if (out[t] === SHOWN) stack.push(t);
  for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
    for (let e = 0; e < 3; e += 1) {
      for (const other of edges.get(edgeKey(t, e)) ?? []) {
        if (out[other] !== MAYBE) continue;
        out[other] = SHOWN;
        stack.push(other);
      }
    }
  }
  for (let t = 0; t < count; t += 1) if (out[t] === MAYBE) out[t] = HIDDEN;
  return out;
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
