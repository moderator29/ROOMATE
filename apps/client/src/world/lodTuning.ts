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

/**
 * The side of a culling tile, in metres (`perf/tiles.ts`). Large enough
 * that a street view sees a handful of tiles, so the draw calls they add
 * stay a few dozen; small enough that what is behind the camera is a tile
 * of its own and is skipped.
 */
export const DISTRICT_TILE_M = 90;

/** A batch lighter than this many triangles is not cut into tiles: one call beats what culling it saves. */
export const DISTRICT_WHOLE_UNDER = 3_000;
