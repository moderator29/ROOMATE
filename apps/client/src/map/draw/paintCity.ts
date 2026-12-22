/**
 * One call that paints the city: any canvas, any view, any hour.
 *
 * The caller has already scaled the canvas to its pixel ratio, so everything
 * here is in screen pixels. Nothing is kept between calls.
 */

import type { MapPalette } from './colours.ts';
import { paintGround, paintStationNames, paintStops, paintStreetNames } from './paintGround.ts';
import { freeWidth } from '../motion.ts';
import { ROOM_PX, landmarkAt, landmarksShown } from './landmarks/anchors.ts';
import { paintLandmark } from './landmarks/index.ts';
import { paintVeil } from './veil.ts';
import { paintSolids } from './paintSolids.ts';
import { nearness, projectorOf, type MapFrame, type MapView } from './projection.ts';
import type { CityDrawing } from './types.ts';

export interface PaintOptions {
  readonly view: MapView;
  readonly frame: MapFrame;
  readonly palette: MapPalette;
  readonly drawing: CityDrawing;
  /** No station names: the map is on its way out to where the districts say theirs. */
  readonly unnamed?: boolean;
}

export function paintCity(ctx: CanvasRenderingContext2D, options: PaintOptions): void {
  const { frame, drawing, palette } = options;
  const p = projectorOf(options.view, frame);
  paintGround(ctx, p, frame, drawing, palette);
  if (options.unnamed !== true) paintStreetNames(ctx, p, frame, drawing, palette);
  paintSolids(ctx, p, frame, drawing, palette);
  paintStops(ctx, p, drawing, palette);
  /* Over it all, the mist on what is shut; and out of it, the landmarks. */
  if (freeWidth(frame) >= ROOM_PX)
    for (const district of drawing.districts)
      if (district.state !== 'open') paintVeil(ctx, p, district, palette);
  const marks = landmarksShown(drawing.districts, p.view.scale, frame)
    .map((district) => ({ id: district.id, at: landmarkAt(district) }))
    .sort((a, b) => nearness(p, a.at.x, a.at.z) - nearness(p, b.at.x, b.at.z));
  for (const { id, at } of marks) paintLandmark(ctx, p, id, at, palette);
  if (options.unnamed !== true) paintStationNames(ctx, p, frame, drawing, palette);
}
