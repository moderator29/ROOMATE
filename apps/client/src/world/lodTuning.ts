/**
 * How far the district is drawn in full.
 *
 * These are render-budget numbers rather than game rules — they say what the
 * renderer may do to hold thirty frames a second on a phone, the same way
 * `RENDER_QUALITY` does — and they sit beside the renderer that reads them.
 * The hysteresis is the important one: without it a player standing on a
 * boundary rebuilds a block's instance buffers every frame.
 */

import type { LodTuning } from '@roomate/world';

export const DISTRICT_LOD: LodTuning = {
  near: 45,
  mid: 110,
  cull: 260,
  hysteresis: 12,
};
