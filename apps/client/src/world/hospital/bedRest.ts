/**
 * The player in bed one at the Mend: where the rig lies him, and whether he
 * is lying there now. The bed's own rest anchor decides the first, the
 * stay's stage the second, so the picture and the rules cannot disagree.
 */

import { MEND_BED_ID, THE_MEND } from '@roomate/content';
import {
  restFrame,
  simMinute,
  stayStage,
  type MendStay,
  type RestFrame,
  type SimClock,
} from '@roomate/sim';

const ANCHOR = THE_MEND.objects.find((o) => o.id === MEND_BED_ID)?.restAt?.[0];

/** Lying in bed one, head on the pillow. Null only if the bed lost its anchor. */
export const MEND_BED_REST: RestFrame | null = ANCHOR === undefined ? null : restFrame(ANCHOR);

/** Whether the stay has the player in the bed right now. */
export function mendLying(stay: MendStay | null, clock: SimClock): boolean {
  return stay !== null && stayStage(stay, simMinute(clock)) === 'treating';
}
