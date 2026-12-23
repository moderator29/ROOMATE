import type { InteriorObjectDef } from '@roomate/content';
import { atTable, restFrame, restFrameFor, type RestFrame } from '@roomate/sim';
import type { Placement } from './crowdPlan.ts';

/**
 * How a visitor is sat: with the chair's own lip, back and table, as a
 * roommate is at home. Given the anchor alone he was slid forward to clear a
 * lip nobody had measured, and hung off the front of a food hall chair.
 */
export function seatedFrame(
  { anchor, objectId, seat }: Extract<Placement, { kind: 'seat' }>,
  objects: readonly InteriorObjectDef[],
): RestFrame {
  const under = objects.find(({ id }) => id === objectId);
  const frame =
    under === undefined || anchor.pose !== 'sit' ? undefined : restFrameFor(under, 'sit', seat);
  return frame === undefined ? { ...restFrame(anchor), on: objectId } : atTable(frame, objects);
}
