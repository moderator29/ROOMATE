/**
 * What a seat needs to know about a body sat in a seated clip, measured off
 * the posed model (`posedBody.testkit.ts`): how far his back reaches behind
 * his hip bone, and the outline of his lap a belt goes over. `seatFit.test.ts`
 * checks the tables in `packages/content` against these.
 */

import { BELT_OVER_HIP_M, LAP_OUTLINE_DEGREES, SEAT_BACK_LEAN } from '@roomate/content';
import type { PosedBody } from './posedBody.testkit.ts';

/** Metres from the hip bone back to the fur a reclined backrest meets. */
export function backDepth(body: PosedBody): number {
  let depth = 0;
  for (const v of body.points) {
    if (Math.abs(v.x) > 0.2 || v.y < body.hip.y + 0.12 || v.y > body.hip.y + 0.7) continue;
    depth = Math.max(depth, body.hip.z - v.z - (v.y - body.hip.y) * SEAT_BACK_LEAN);
  }
  return depth;
}

/** Half the slice of angle each outline radius is read in: thin, so a thigh is not smeared round. */
const SLICE_DEGREES = 3;

/**
 * His lap's outline at belt height, metres from his hip bone at each of
 * `LAP_OUTLINE_DEGREES`: the furthest fur in a thin slice at that angle,
 * his two sides taken together (none there: nought). A belt drawn over it hugs a boxy
 * build and a round one alike, where an ellipse cut into one and stood off
 * the other.
 */
export function lapOutline(body: PosedBody): readonly number[] {
  const band = body.points.filter((v) => Math.abs(v.y - (body.hip.y + BELT_OVER_HIP_M)) < 0.04);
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
