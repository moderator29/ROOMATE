/**
 * A shut district's picture: its landmark, close up, coming out of the mist.
 * The map above the card already shows where it is; this shows what.
 */

import { MAP_BEARING, MAP_LIMITS } from '../../motion.ts';
import type { MapPalette } from '../colours.ts';
import { plainFrame, projectorOf } from '../projection.ts';
import { paintVeil } from '../veil.ts';
import type { DrawnDistrict } from '../types.ts';
import { paintLandmark } from './index.ts';

/** Kept at the city view's lean, where the landmark was made to be seen from. */
const SCALE = 0.62;

export function paintPortrait(
  ctx: CanvasRenderingContext2D,
  district: DrawnDistrict,
  size: { readonly width: number; readonly height: number },
  palette: MapPalette,
): void {
  const { width, height } = size;
  const ground = ctx.createLinearGradient(0, 0, 0, height);
  ground.addColorStop(0, palette.tokens.landDeep);
  ground.addColorStop(1, palette.tokens.land);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, height);
  const p = projectorOf(
    {
      cx: district.centre.x,
      cz: district.centre.z,
      scale: SCALE,
      bearing: MAP_BEARING,
      tilt: MAP_LIMITS.leanFar,
    },
    plainFrame(width, height),
  );
  const mist = { width: (width / SCALE) * 1.1, depth: (height / SCALE) * 1.3 };
  paintVeil(ctx, p, { ...district, id: `${district.id}:portrait`, size: mist }, palette);
  const foot = {
    x: district.centre.x - 6,
    z: district.centre.z + (height * 0.41) / (SCALE * Math.cos(MAP_LIMITS.leanFar)),
  };
  paintLandmark(ctx, p, district.id, foot, palette, { tall: height * 0.8 });
}
