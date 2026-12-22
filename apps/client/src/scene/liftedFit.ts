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
 * 2. **The cover.** The body under cloth is not drawn, so nothing pokes
 *    through and the cloth is never blown up to clear a body. Under a garment
 *    the wearer's own trunk and limbs are his own clothes and are hidden
 *    whole where the cloth reaches (and on to the wrist or ankle of a limb it
 *    sleeves); his tail, his neck fur over a collar, and whatever is beyond
 *    the cloth (his trousers under a jacket) stay. `covered` has the rules.
 * 3. **The fit list.** How far a body still stands out through the fitted
 *    cloth is one number (`standsOut`); a garment is offered only to the
 *    models that stay near the number of the raccoon it came off.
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
   * with covered body all round it. What runs on out into the open is not.
   */
  readonly island: number;
  /**
   * How far from the cloth, through it or past its end, the wearer's own
   * trunk and limbs are hidden: under a garment his own clothes are not
   * drawn, to the wrist and the ankle.
   */
  readonly own: number;
  /** How deep under the cloth is still under it. */
  readonly under: number;
  /** How deep under a collar a neck is hidden: no deeper, or the collar stands round a hole. */
  readonly underCollar: number;
  /** How far along his own surface from the open tail its root runs: the cloth's reach and a little. */
  readonly tailRoot: number;
}

/** In the cast's bind space, where a raccoon stands two units tall. */
export const COVER: CoverRule = {
  through: 0.045,
  island: 0.16,
  own: 0.2,
  under: 0.24,
  underCollar: 0.04,
  tailRoot: 0.24,
};

/** His own trunk and limbs: under a garment, what is on them is his own clothing. */
const OWN = new Set([
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'LeftShoulder',
  'RightShoulder',
  'LeftArm',
  'LeftForeArm',
  'RightArm',
  'RightForeArm',
  'LeftUpLeg',
  'LeftLeg',
  'RightUpLeg',
  'RightLeg',
]);
/** Where fur overhangs a collar. */
const COLLAR = new Set(['Neck', 'Head', 'HeadTop_End', 'headfront']);
const LEG = /(UpLeg|Leg|Foot)$/;

export interface Surface {
  readonly position: ArrayLike<number>;
  readonly index: ArrayLike<number>;
}

export interface SkinnedSurface extends Surface, FitSkeleton {
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
}

/** Fitted cloth: where it sits on the wearer, and which joints move it (by its own joint names). */
export interface ClothSurface extends Surface {
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
  readonly joints: readonly string[];
}

/** A limb the cloth runs along for at least this share of its bone is in a sleeve or a trouser leg. */
const SLEEVE_SHARE = 0.6;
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

/** How far along each of the wearer's bones the cloth runs, and whether that sleeves the limb. */
interface Reach {
  /** Two numbers a joint: where along the bone (0 at the joint, 1 at the next) the cloth starts and ends. */
  readonly span: Float32Array;
  /** By joint: a limb the cloth runs along most of, a sleeve or a trouser leg. */
  readonly sleeves: readonly boolean[];
  /** By joint: where the bone starts and the way it runs, over its length squared (seven numbers). */
  readonly bone: Float32Array;
}

/**
 * Where the cloth lies along the wearer's own bones. For each of his joints,
 * the cloth that the same joint moves is laid along the bone to the next
 * joint. A jacket's hem lies on the tops of the thighs and reaches no
 * further; a suit's trousers run the whole leg.
 */
function reachOf(body: FitSkeleton, cloth: ClothSurface): Reach {
  const count = body.joints.length;
  const span = new Float32Array(count * 2);
  const bone = new Float32Array(count * 7);
  const sleeves = body.joints.map((name, joint) => {
    span[joint * 2] = Infinity;
    span[joint * 2 + 1] = -Infinity;
    const child = POINTS_AT[name];
    const clothJoint = cloth.joints.indexOf(name);
    const end = child === undefined ? null : jointAt(body, child);
    if (clothJoint < 0 || end === null) return false;
    const ax = body.jointPosition[joint * 3] ?? 0;
    const ay = body.jointPosition[joint * 3 + 1] ?? 0;
    const az = body.jointPosition[joint * 3 + 2] ?? 0;
    const bx = end[0] - ax;
    const by = end[1] - ay;
    const bz = end[2] - az;
    const length = bx * bx + by * by + bz * bz || 1;
    bone.set([ax, ay, az, bx, by, bz, length], joint * 7);
    let from = Infinity;
    let to = -Infinity;
    for (let v = 0; v < cloth.position.length / 3; v += 1) {
      let weight = 0;
      for (let k = 0; k < 4; k += 1)
        if (cloth.skinIndex[v * 4 + k] === clothJoint) weight += cloth.skinWeight[v * 4 + k] ?? 0;
      if (weight < 0.5) continue;
      const along =
        (((cloth.position[v * 3] ?? 0) - ax) * bx +
          ((cloth.position[v * 3 + 1] ?? 0) - ay) * by +
          ((cloth.position[v * 3 + 2] ?? 0) - az) * bz) /
        length;
      from = Math.min(from, along);
      to = Math.max(to, along);
    }
    span[joint * 2] = from;
    span[joint * 2 + 1] = to;
    return LIMBS.has(name) && Math.min(1, to) - Math.max(0, from) >= SLEEVE_SHARE;
  });
  return { span, sleeves, bone };
}

/** Past the end of the cloth along a bone by more than this share of the bone, a body is beyond it. */
const BEYOND = 0.08;

/** Whether a point on a joint lies beyond where the cloth reaches along that joint's bone. */
function beyond(reach: Reach, joint: number, x: number, y: number, z: number): boolean {
  const from = reach.span[joint * 2] ?? Infinity;
  const to = reach.span[joint * 2 + 1] ?? -Infinity;
  if (from > to) return true;
  const o = joint * 7;
  const along =
    ((x - (reach.bone[o] ?? 0)) * (reach.bone[o + 3] ?? 0) +
      (y - (reach.bone[o + 1] ?? 0)) * (reach.bone[o + 4] ?? 0) +
      (z - (reach.bone[o + 2] ?? 0)) * (reach.bone[o + 5] ?? 0)) /
    (reach.bone[o + 6] ?? 1);
  return along < from - BEYOND || along > to + BEYOND;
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

/** The joint that moves most of each triangle. */
function leadJoint(body: SkinnedSurface): Uint16Array {
  const count = body.index.length / 3;
  const out = new Uint16Array(count);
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
    out[t] = lead;
  }
  return out;
}

const SHOWN = 0;
const HIDDEN = 1;
/** Hidden unless a walk from open body reaches it. */
const MAYBE_OPEN = 2;
/** Hidden unless a walk from the tail reaches it: the tail's own root. */
const MAYBE_TAIL = 3;
const TAIL = 4;

/**
 * Walk from every triangle in a `from` state through those in `through`,
 * turning them `to`, no further than `reach` along the surface (measured
 * centre to centre).
 */
function spread(
  body: Surface,
  state: Uint8Array,
  centre: Float32Array,
  from: readonly number[],
  through: number,
  to: number,
  reach = Infinity,
): void {
  const welded = weld(body.position);
  const count = body.index.length / 3;
  const edges = new Map<number, number[]>();
  const size = welded.length;
  const edgeKey = (t: number, e: number): number => {
    const a = welded[body.index[t * 3 + e] ?? 0] ?? 0;
    const b = welded[body.index[t * 3 + ((e + 1) % 3)] ?? 0] ?? 0;
    return Math.min(a, b) * size + Math.max(a, b);
  };
  const walked = new Float32Array(count).fill(Infinity);
  const stack: number[] = [];
  for (let t = 0; t < count; t += 1) {
    const now = state[t] ?? SHOWN;
    if (from.includes(now)) {
      stack.push(t);
      walked[t] = 0;
    } else if (now !== through) continue;
    for (let e = 0; e < 3; e += 1) {
      const key = edgeKey(t, e);
      const list = edges.get(key);
      if (list === undefined) edges.set(key, [t]);
      else list.push(t);
    }
  }
  const reached: number[] = [];
  for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
    for (let e = 0; e < 3; e += 1) {
      for (const other of edges.get(edgeKey(t, e)) ?? []) {
        if (state[other] !== through) continue;
        const step = Math.hypot(
          (centre[t * 3] ?? 0) - (centre[other * 3] ?? 0),
          (centre[t * 3 + 1] ?? 0) - (centre[other * 3 + 1] ?? 0),
          (centre[t * 3 + 2] ?? 0) - (centre[other * 3 + 2] ?? 0),
        );
        const far = (walked[t] ?? 0) + step;
        if (far > reach || far >= (walked[other] ?? Infinity)) continue;
        if (walked[other] === Infinity) reached.push(other);
        walked[other] = far;
        stack.push(other);
      }
    }
  }
  for (const t of reached) state[t] = to;
}

/**
 * One entry for each of the body's triangles: 1 where it is not drawn under
 * the cloth.
 *
 * `cloth` is the fitted cloth; `rimEdge` is one entry for each of its
 * triangle edges (three a triangle), 1 where that edge is open (`openEdges`).
 *
 * - His own trunk and limbs near the cloth are hidden whole, through it and,
 *   along a limb the cloth sleeves, past its end: what is there is his own
 *   shirt, cuff or turn-up.
 * - His tail never is: it is what runs out behind his legs clear of the cloth,
 *   with its root.
 * - His neck is hidden only just under a collar, so the collar is never a
 *   ring round a hole.
 * - Anything else (a shoulder, a paw, a foot) is hidden under the cloth or
 *   just through it, and left alone past the cloth's open edge.
 */
export function covered(
  body: SkinnedSurface,
  cloth: ClothSurface,
  rimEdge: ArrayLike<number>,
  rule: CoverRule = COVER,
): Uint8Array<ArrayBuffer> {
  const state = cover(body, cloth, rimEdge, rule);
  for (let t = 0; t < state.length; t += 1)
    state[t] = state[t] === SHOWN || state[t] === TAIL ? 0 : 1;
  return state;
}

/**
 * How much of the wearer stands out through a garment that is too slim for
 * him, as one number: over every triangle of his that is still drawn, lies
 * over the cloth (not past its open edge) and is not his head, paw, foot or
 * tail, its area times how far outside the cloth it stands. In the mesh's
 * units cubed, times a thousand. Nothing for a perfect fit; the Boss's mane
 * over a slim jacket is a large number. `tools/garments/fits.ts` lists the
 * cast by it, and a garment's fit list is everyone under a threshold.
 *
 * Under trousers it also counts what the cloth hid of his trunk standing
 * outside it: the hem of his own long top, eaten ragged where it hung over
 * the waistband.
 *
 * It does not see what hangs clear behind him below the waist, because that
 * is how a tail is known: the Landlord's coat skirt is missed, and is ruled
 * out by eye (`notFor` in the garment's spec).
 */
export function standsOut(
  body: SkinnedSurface,
  cloth: ClothSurface,
  rimEdge: ArrayLike<number>,
  rule: CoverRule = COVER,
): number {
  const state = cover(body, cloth, rimEdge, rule);
  const grid = new ClothGrid(cloth, rimEdge, 0.04, STANDS_OUT_REACH);
  const lead = leadJoint(body);
  const skip = body.joints.map((name) => NOT_UNDER_CLOTH.test(name));
  /* Under trousers, the hem of his own top hanging over the waistband is his trunk, hidden, outside the cloth. */
  let clothTop = -Infinity;
  for (let i = 1; i < cloth.position.length; i += 3)
    clothTop = Math.max(clothTop, cloth.position[i] ?? 0);
  const isTop = clothTop >= (jointAt(body, 'Spine1')?.[1] ?? -Infinity);
  const trunk = body.joints.map((name) => OWN.has(name) && !LIMBS.has(name));
  let total = 0;
  for (let t = 0; t < state.length; t += 1) {
    const eaten = state[t] === HIDDEN && !isTop && trunk[lead[t] ?? 0] === true;
    if ((state[t] !== SHOWN && !eaten) || skip[lead[t] ?? 0] === true) continue;
    const corner = [0, 1, 2].map((k) => {
      const v = (body.index[t * 3 + k] ?? 0) * 3;
      return [body.position[v] ?? 0, body.position[v + 1] ?? 0, body.position[v + 2] ?? 0];
    });
    const [a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0]] = corner;
    grid.nearest(
      ((a[0] ?? 0) + (b[0] ?? 0) + (c[0] ?? 0)) / 3,
      ((a[1] ?? 0) + (b[1] ?? 0) + (c[1] ?? 0)) / 3,
      ((a[2] ?? 0) + (b[2] ?? 0) + (c[2] ?? 0)) / 3,
    );
    if (grid.distance === Infinity || grid.rim || grid.side < 0) continue;
    if (eaten && grid.distance < EATEN_FROM) continue;
    const u = [(b[0] ?? 0) - (a[0] ?? 0), (b[1] ?? 0) - (a[1] ?? 0), (b[2] ?? 0) - (a[2] ?? 0)];
    const w = [(c[0] ?? 0) - (a[0] ?? 0), (c[1] ?? 0) - (a[1] ?? 0), (c[2] ?? 0) - (a[2] ?? 0)];
    const area =
      Math.hypot(
        (u[1] ?? 0) * (w[2] ?? 0) - (u[2] ?? 0) * (w[1] ?? 0),
        (u[2] ?? 0) * (w[0] ?? 0) - (u[0] ?? 0) * (w[2] ?? 0),
        (u[0] ?? 0) * (w[1] ?? 0) - (u[1] ?? 0) * (w[0] ?? 0),
      ) / 2;
    total += area * grid.distance;
  }
  return total * 1000;
}

/** Outside the cloth by at least this, a hidden piece of his trunk was the hem of his own top. */
const EATEN_FROM = 0.012;
/** How far from the cloth a body still counts as standing out through it. */
const STANDS_OUT_REACH = 0.3;
/** Joints that are never under a garment for the trunk and limbs. */
const NOT_UNDER_CLOTH = /^(Head|HeadTop_End|headfront)$|Hand|Foot|Toe/;

/** Each of the body's triangles as shown, hidden or tail (see `covered`). */
function cover(
  body: SkinnedSurface,
  cloth: ClothSurface,
  rimEdge: ArrayLike<number>,
  rule: CoverRule,
): Uint8Array<ArrayBuffer> {
  const reach = Math.max(rule.through, rule.island, rule.own, rule.under);
  const grid = new ClothGrid(cloth, rimEdge, 0.04, reach);
  const lead = leadJoint(body);
  const own = body.joints.map((name) => OWN.has(name));
  const collar = body.joints.map((name) => COLLAR.has(name));
  const leg = body.joints.map((name) => LEG.test(name));
  const lies = reachOf(body, cloth);
  const limb = body.joints.map((name) => LIMBS.has(name));
  let clothFoot = Infinity;
  let clothTop = -Infinity;
  for (let i = 1; i < cloth.position.length; i += 3) {
    clothFoot = Math.min(clothFoot, cloth.position[i] ?? 0);
    clothTop = Math.max(clothTop, cloth.position[i] ?? 0);
  }
  /* A top reaches his chest; trousers stop at the waist. */
  const isTop = clothTop >= (jointAt(body, 'Spine1')?.[1] ?? -Infinity);

  /* Where his legs and hips stand: a tail is what runs out behind them, below the waist. */
  let low = Infinity;
  let high = -Infinity;
  for (let i = 1; i < body.position.length; i += 3) {
    low = Math.min(low, body.position[i] ?? 0);
    high = Math.max(high, body.position[i] ?? 0);
  }
  let legBack = Infinity;
  let waist = -Infinity;
  body.joints.forEach((name, joint) => {
    if (name === 'Hips') waist = (body.jointPosition[joint * 3 + 1] ?? 0) + 0.1 * (high - low);
    if (LEG.test(name)) legBack = Math.min(legBack, body.jointPosition[joint * 3 + 2] ?? 0);
  });

  const count = body.index.length / 3;
  const out = new Uint8Array(count);
  const centre = new Float32Array(count * 3);
  /** Whether there is cloth over a triangle of his, looking out along its face. */
  const clothOver = (t: number): boolean => {
    const p = [0, 1, 2].map((k) => (body.index[t * 3 + k] ?? 0) * 3);
    const at = (k: number, axis: number): number => body.position[(p[k] ?? 0) + axis] ?? 0;
    const ux = at(1, 0) - at(0, 0);
    const uy = at(1, 1) - at(0, 1);
    const uz = at(1, 2) - at(0, 2);
    const wx = at(2, 0) - at(0, 0);
    const wy = at(2, 1) - at(0, 1);
    const wz = at(2, 2) - at(0, 2);
    const nx = uy * wz - uz * wy;
    const ny = uz * wx - ux * wz;
    const nz = ux * wy - uy * wx;
    const length = Math.hypot(nx, ny, nz) || 1;
    return grid.hits(
      (at(0, 0) + at(1, 0) + at(2, 0)) / 3,
      (at(0, 1) + at(1, 1) + at(2, 1)) / 3,
      (at(0, 2) + at(1, 2) + at(2, 2)) / 3,
      nx / length,
      ny / length,
      nz / length,
      rule.under,
    );
  };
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
    centre.set([x, y, z], t * 3);
    const joint = lead[t] ?? 0;
    const tailPlace = z < legBack && y < waist && (own[joint] === true || leg[joint] === true);
    grid.nearest(x, y, z);
    if (grid.distance === Infinity || (grid.side >= 0 && grid.distance > rule.own)) {
      if (tailPlace) out[t] = TAIL;
      continue;
    }
    if (own[joint] === true) {
      /*
       * Beyond where the cloth reaches, his own body is his own: his
       * trousers below a jacket's hem. Along a limb that is measured on its
       * bone; on his trunk it is simply below the cloth's lowest point (the
       * joints of a trunk share their cloth too freely to measure by bone).
       * There only what is right against the cloth goes. The one exception is a
       * limb the cloth sleeves, hidden on to the wrist or the ankle: there it
       * is the cuff of his own jumper past the end of a suit sleeve.
       */
      const past =
        limb[joint] === true
          ? lies.sleeves[joint] !== true && beyond(lies, joint, x, y, z)
          : y < clothFoot - BEYOND;
      if (past) {
        if (!grid.rim && grid.distance <= rule.through) out[t] = HIDDEN;
        continue;
      }
      /*
       * His trunk where the nearest cloth is an open edge: in a jacket's
       * open front it is his own shirt showing, as it should; under a suit
       * jacket's hem it is under the trousers. Looking out from his body
       * tells them apart: cloth over it, or none.
       */
      if (grid.rim && limb[joint] !== true && !clothOver(t)) continue;
      if (grid.side < 0) out[t] = grid.distance <= rule.under ? HIDDEN : SHOWN;
      else if (grid.distance <= rule.through) out[t] = HIDDEN;
      /*
       * Standing clear outside the cloth, his trunk is hidden under a top (his
       * own shirt, bulkier than the jacket). Outside a pair of trousers it is
       * the hem of his own top hanging over the waistband, and stays.
       */ else if (limb[joint] !== true && !isTop) continue;
      else out[t] = tailPlace ? MAYBE_TAIL : HIDDEN;
      continue;
    }
    if (grid.rim) continue;
    if (collar[joint] === true) {
      if (grid.side < 0 && grid.distance <= rule.underCollar) out[t] = HIDDEN;
      continue;
    }
    if (grid.side < 0) out[t] = grid.distance <= rule.under ? HIDDEN : SHOWN;
    else if (grid.distance <= rule.through) out[t] = HIDDEN;
    else if (grid.distance <= rule.island) out[t] = MAYBE_OPEN;
  }

  spread(body, out, centre, [TAIL], MAYBE_TAIL, TAIL, rule.tailRoot);
  spread(body, out, centre, [SHOWN, TAIL], MAYBE_OPEN, SHOWN);
  for (let t = 0; t < count; t += 1) if (out[t] !== SHOWN && out[t] !== TAIL) out[t] = HIDDEN;
  return out;
}

/** Inside the outer cloth by less than this, an inner triangle would flicker through it. */
const TOO_CLOSE_UNDER = 0.012;

/**
 * One garment under another: one entry for each of the inner cloth's
 * triangles, 1 where it would come through the outer one and is not drawn.
 *
 * Cloth under cloth is left to the depth of the picture: the shirt is drawn
 * whole, the jacket in front of it, and the line where the lapel crosses the
 * shirt is as clean as the lapel. (Leaving out every shirt triangle the
 * jacket is over cut that line in triangle-sized teeth.) Only what stands
 * outside the jacket, or so close under it that it would flicker through,
 * is left out. Past the jacket's open edge the shirt is always drawn.
 */
export function under(
  inner: Surface,
  outer: Surface,
  outerRim: ArrayLike<number>,
  rule: CoverRule = COVER,
): Uint8Array<ArrayBuffer> {
  const grid = new ClothGrid(outer, outerRim, 0.04, rule.own);
  const count = inner.index.length / 3;
  const out = new Uint8Array(count);
  for (let t = 0; t < count; t += 1) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = 0; k < 3; k += 1) {
      const v = inner.index[t * 3 + k] ?? 0;
      x += (inner.position[v * 3] ?? 0) / 3;
      y += (inner.position[v * 3 + 1] ?? 0) / 3;
      z += (inner.position[v * 3 + 2] ?? 0) / 3;
    }
    grid.nearest(x, y, z);
    if (grid.distance === Infinity || grid.rim) continue;
    if (grid.side >= 0 || grid.distance <= TOO_CLOSE_UNDER) out[t] = 1;
  }
  return out;
}

/**
 * The cloth's triangles without its caps. A cap closes a hem or a cuff so
 * nobody sees up a trouser leg; the lifting tool gives every corner of one
 * the same place on the colour map, which is how it is known here. A cap is
 * drawn, but it is not cloth a body can be under: a foot comes out through it.
 */
export function withoutCaps(
  index: ArrayLike<number>,
  uv: ArrayLike<number>,
): Uint32Array<ArrayBuffer> {
  return split(index, uv, false);
}

/** The caps alone: the triangles `withoutCaps` leaves out. */
export function capsOf(index: ArrayLike<number>, uv: ArrayLike<number>): Uint32Array<ArrayBuffer> {
  return split(index, uv, true);
}

function split(
  index: ArrayLike<number>,
  uv: ArrayLike<number>,
  caps: boolean,
): Uint32Array<ArrayBuffer> {
  const kept: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] ?? 0;
    const b = index[t + 1] ?? 0;
    const c = index[t + 2] ?? 0;
    const same =
      uv[a * 2] === uv[b * 2] &&
      uv[a * 2] === uv[c * 2] &&
      uv[a * 2 + 1] === uv[b * 2 + 1] &&
      uv[a * 2 + 1] === uv[c * 2 + 1];
    if (same === caps) kept.push(a, b, c);
  }
  return Uint32Array.from(kept);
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
