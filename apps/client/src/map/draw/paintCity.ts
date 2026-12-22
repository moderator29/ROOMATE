/**
 * One call that paints the city: any canvas, any view, any hour.
 *
 * The caller has already scaled the canvas to its pixel ratio, so everything
 * here is in screen pixels. Nothing is kept between calls.
 */

import type { MapPalette } from './colours.ts';
import { paintGround, paintStops } from './paintGround.ts';
import { paintSolids } from './paintSolids.ts';
import { projectorOf, type MapFrame, type MapView } from './projection.ts';
import type { CityDrawing } from './types.ts';

export interface PaintOptions {
  readonly view: MapView;
  readonly frame: MapFrame;
  readonly palette: MapPalette;
  readonly drawing: CityDrawing;
}

export function paintCity(ctx: CanvasRenderingContext2D, options: PaintOptions): void {
  const p = projectorOf(options.view, options.frame);
  paintGround(ctx, p, options.frame, options.drawing, options.palette);
  paintSolids(ctx, p, options.frame, options.drawing, options.palette);
  paintStops(ctx, p, options.frame, options.drawing, options.palette);
}
