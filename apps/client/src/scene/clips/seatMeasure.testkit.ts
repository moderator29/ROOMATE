/**
 * What a seat needs to know about a body sat in a seated clip, measured off
 * the posed model (`posedBody.testkit.ts`): how far his back reaches behind
 * his hip bone, and the outline a lap belt wraps round. `seatFit.test.ts`
 * checks the tables in `packages/content` against these.
 */

import { BELT_OVER_HIP_M, SEAT_BACK_LEAN } from '@roomate/content';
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

/**
 * Where a lap belt goes on him, metres from his hip bone: half the width of
 * his hips at belt height (the straps come up past them), and how far ahead
 * the front of his belly is there (the buckle sits on it). Knees and the
 * paws on them are left out: the belt goes under them.
 */
export function beltFit(body: PosedBody): { readonly half: number; readonly front: number } {
  const band = body.points.filter((v) => Math.abs(v.y - (body.hip.y + BELT_OVER_HIP_M)) < 0.04);
  const sides = band.filter((v) => Math.abs(v.z - body.hip.z) < 0.06);
  const middle = band.filter((v) => Math.abs(v.x - body.hip.x) < 0.08 && v.z < body.hip.z + 0.3);
  return {
    half: Math.max(...sides.map((v) => Math.abs(v.x - body.hip.x))),
    front: Math.max(...middle.map((v) => v.z - body.hip.z)),
  };
}
