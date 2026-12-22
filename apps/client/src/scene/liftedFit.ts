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
 * 2. **The cover.** The wearer is tucked in under the cloth, vertex by vertex,
 *    and nothing of him is cut open at its edge (`liftedTuck.ts`); a trouser
 *    hem is draped over his own shoe (`liftedHem.ts`).
 * 3. **The fit list.** How far a body still stands out through the fitted
 *    cloth is one number (`standsOut` in `liftedTuck.ts`); a garment is offered only to the
 *    models that stay near the number of the raccoon it came off.
 */

import { ClothGrid, openEdges, type Surface } from './clothGrid.ts';
import {
  POINTS_AT,
  jointAt,
  type ClothSurface,
  type FitSkeleton,
  type SkinnedSurface,
} from './liftedReach.ts';

export { openEdges };
export type { ClothSurface, FitSkeleton, SkinnedSurface };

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

/** Where fur overhangs a collar. */
const COLLAR = new Set(['Neck', 'Head', 'HeadTop_End', 'headfront']);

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
