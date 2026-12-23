/**
 * How deep the glasses stand, so the eye is drawn on the lens and not again
 * on the fur behind it.
 *
 * The features are thrown straight along the forward axis and land on
 * everything in their way: seen from above, the Freeloader had one pair of
 * eyes in his glasses and another looking over them (22 December). A lens is
 * near enough flat, so a plane through it tells the two apart: skin more than
 * `w` behind the plane wears no eye. The planes are measured off the models
 * beforehand (`LENS_PLANES`, `lensMeasure.testkit.ts`): it takes a pass over
 * every triangle, which is no work for a phone in the middle of a game.
 */

import { MathUtils, Vector4 } from 'three';
import { LENS_PLANES } from '@roomate/content';

/** The eye starts to go at this share of `w`. */
const FADES_FROM = 0.7;

/** The lens over one eye, for the shader. */
export interface LensDepth {
  /** `z = x + y·px + z·py`, and in `w` how far behind it the fur begins: nought when there is no telling. */
  readonly plane: Vector4;
  /** Over this height the eye is on the fur, clear of the lens, and is left there. */
  readonly rim: number;
}

/** The lens over each eye, his right (+x) first. */
export type BothLenses = readonly [LensDepth, LensDepth];

const lensAt = ([a, b, c, w, rim]: readonly [
  number,
  number,
  number,
  number,
  number,
]): LensDepth => ({
  plane: new Vector4(a, b, c, w),
  rim,
});
const NO_LENSES: BothLenses = [lensAt([0, 0, 0, 0, 0]), lensAt([0, 0, 0, 0, 0])];

/** Both lenses of a raccoon, by whose face it is; none, and the eye is drawn on whatever is there. */
export function lensesOf(who: string): BothLenses {
  const [right, left] = LENS_PLANES[who] ?? [];
  return right === undefined || left === undefined ? NO_LENSES : [lensAt(right), lensAt(left)];
}

/** How bare of an eye a point of his skin is for lying behind the lens: 0 it wears the eye, 1 it does not. */
export function behindLens({ plane, rim }: LensDepth, x: number, y: number, z: number): number {
  if (plane.w <= 0 || y >= rim) return 0;
  return MathUtils.smoothstep(
    plane.x + plane.y * x + plane.z * y - z,
    plane.w * FADES_FROM,
    plane.w,
  );
}

/** The same rule for the shader, at `p` and `vRoomateFace.z` on the side `side`. */
export const BEHIND_LENS = `
    vec4 lensPlane = side > 0.0 ? roomateFaceDeepA : roomateFaceDeepB;
    float lensRim = side > 0.0 ? roomateFaceRim.x : roomateFaceRim.y;
    float behindLens = lensPlane.w <= 0.0 || p.y >= lensRim ? 0.0
      : smoothstep(lensPlane.w * ${String(FADES_FROM)}, lensPlane.w, dot(lensPlane.xyz, vec3(1.0, p)) - vRoomateFace.z);`;
