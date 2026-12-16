/**
 * A sweep blocked the way the crumbs move (`sweptCrumbs` in the sim): the
 * sweeper starts behind the broom at the patch's far end, edges towards the
 * pile at the pace the broom's head goes, so the head is always on the line
 * of crumbs it is pushing, then holds the dustpan at the pile.
 *
 * The same numbers as the sim's `sweepStand`, worked out here because
 * content cannot import the sim; `tools/film1/slotTakes.test.ts` holds the
 * two together.
 */

import type { Blocking, PlanPoint } from '../comedy/directed.js';
import type { Expression } from '../face/expressions.js';
import { FLOOR_DIRT, floorPatch } from '../apartment/floorDirt.js';

export interface SweepBeats {
  /** Where he has to be standing when the sweep starts. */
  readonly start: PlanPoint;
  /** Where he stands with the dustpan, `broomAheadM` from the pile. */
  readonly end: PlanPoint;
  readonly beats: readonly Blocking[];
}

/** The beats of one sweep of `patchId` from `from` to `to` seconds. */
export function sweepBeats(
  patchId: string,
  from: number,
  to: number,
  expression: Expression,
): SweepBeats {
  const patch = floorPatch(patchId);
  if (patch === undefined) throw new Error(`No floor patch ${patchId}.`);
  const dx = patch.fromX - patch.pileX;
  const dz = patch.fromZ - patch.pileZ;
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  const stand = (along: number): PlanPoint => [
    patch.pileX + ux * (along + FLOOR_DIRT.broomAheadM),
    patch.pileZ + uz * (along + FLOOR_DIRT.broomAheadM),
  ];
  const strokes = (to - from) * FLOOR_DIRT.sweepShare;
  /* The head runs on a little past the pile, so it is there this share of the way. */
  const arrives = from + strokes * (length / (length + FLOOR_DIRT.catchM));
  const pan = from + strokes;
  const facing = (Math.atan2(-ux, -uz) * 180) / Math.PI;
  const start = stand(length);
  const end = stand(0);
  return {
    start,
    end,
    beats: [
      {
        from,
        to: arrives,
        path: [start, end],
        working: true,
        facing,
        clip: 'sweep-floor',
        expression,
      },
      { from: arrives, to: pan, at: end, facing, clip: 'sweep-floor', expression },
      {
        from: pan,
        to,
        at: end,
        look: [patch.pileX, patch.pileZ],
        clip: 'dustpan',
        expression: 'neutral',
      },
    ],
  };
}
