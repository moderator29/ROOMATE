/**
 * What a seat needs to know about a body sat in a seated clip, measured off
 * the posed model (`posedBody.testkit.ts`): how far his back reaches behind
 * his hip bone, and the outline of his lap a belt goes over. `seatFit.test.ts`
 * checks the tables in `packages/content` against these.
 */

import { BELT_OVER_HIP_M, LAP_OUTLINE_DEGREES, SEAT_BACK_LEAN } from '@roomate/content';
import type { Vector3 } from 'three';
import type { LoadedBody, PosedBody } from './posedBody.testkit.ts';

/** Metres from the hip bone back to the fur a reclined backrest meets. */
export function backDepth(body: PosedBody): number {
  let depth = 0;
  for (const v of body.points) {
    if (Math.abs(v.x) > 0.2 || v.y < body.hip.y + 0.12 || v.y > body.hip.y + 0.7) continue;
    depth = Math.max(depth, body.hip.z - v.z - (v.y - body.hip.y) * SEAT_BACK_LEAN);
  }
  return depth;
}

/** Tail or arm enough to be left out of what the rest of him is. */
const LIMB = 0.3;

/** His trunk and his legs alone, in a pose of his: a belt lies on those, and his paws lie on the belt. */
export function trunkOf(loaded: LoadedBody, body: PosedBody): readonly Vector3[] {
  return body.points.filter(
    (_, i) => (loaded.tail[i] ?? 0) <= LIMB && (loaded.arms[i] ?? 0) <= LIMB,
  );
}

/** Half the slice of angle each outline radius is read in: thin, so a thigh is not smeared round. */
const SLICE_DEGREES = 3;

/**
 * His lap's outline at belt height, metres from his hip bone at each of
 * `LAP_OUTLINE_DEGREES`: the furthest fur in a thin slice at that angle,
 * his arms and his tail left out and his two sides taken together (none there:
 * nought). A belt drawn over it hugs a boxy
 * build and a round one alike, where an ellipse cut into one and stood off
 * the other.
 */
export function lapOutline(loaded: LoadedBody, body: PosedBody): readonly number[] {
  const band = trunkOf(loaded, body).filter(
    (v) => Math.abs(v.y - (body.hip.y + BELT_OVER_HIP_M)) < 0.04,
  );
  return LAP_OUTLINE_DEGREES.map((deg) => {
    let far = 0;
    for (const v of band) {
      const x = Math.abs(v.x - body.hip.x);
      const z = v.z - body.hip.z;
      const r = Math.hypot(x, z);
      if (r > 0.45 || z < -0.02) continue;
      const a = (Math.atan2(z, x) * 180) / Math.PI;
      if (Math.abs(a - deg) <= SLICE_DEGREES) far = Math.max(far, r);
    }
    return far;
  });
}

/**
 * How far his back reaches at one height, towards the room's +z or -z (`way`), sliced through his
 * skin's own triangles, over the middle `halfM` metres either side of his hip
 * bone. His tail is left out. A coarse mesh has no corner in a thin band, but
 * a slice always meets it.
 */
export function backReach(
  loaded: LoadedBody,
  body: PosedBody,
  y: number,
  way: 1 | -1 = 1,
  halfM = 0.1,
): number {
  const { points } = body;
  const { triangles, tail } = loaded;
  let far = -Infinity;
  const cut: { x: number; z: number }[] = [];
  for (let t = 0; t + 2 < triangles.length; t += 3) {
    cut.length = 0;
    for (let e = 0; e < 3; e += 1) {
      const i = triangles[t + e] ?? 0;
      const j = triangles[t + ((e + 1) % 3)] ?? 0;
      const [a, b] = [points[i], points[j]];
      if (a === undefined || b === undefined || (tail[i] ?? 0) > LIMB) continue;
      if (a.y > y === b.y > y) continue;
      const k = (y - a.y) / (b.y - a.y);
      cut.push({ x: a.x + (b.x - a.x) * k - body.hip.x, z: a.z + (b.z - a.z) * k });
    }
    const [p, q] = cut;
    if (p === undefined || q === undefined) continue;
    /* Only the part of the cut that is across the middle of him. */
    for (let k = 0; k <= 1; k += 0.25) {
      if (Math.abs(p.x + (q.x - p.x) * k) <= halfM)
        far = Math.max(far, way * (p.z + (q.z - p.z) * k));
    }
  }
  return far;
}
