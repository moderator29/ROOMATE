/**
 * One call that paints the city: any canvas, any view, any hour.
 *
 * The caller has already scaled the canvas to its pixel ratio, so everything
 * here is in screen pixels. Nothing is kept between calls.
 */

import type { MapPalette } from './colours.ts';
import { groundSlices, paintStationNames, paintStops, paintStreetNames } from './paintGround.ts';
import { freeWidth } from '../motion.ts';
import { ROOM_PX, landmarkAt, landmarksShown } from './landmarks/anchors.ts';
import { paintBeam, paintNight, paintRiverLight } from './moonlight.ts';
import { paintLandmark, paintLandmarkMoving, pointOf } from './landmarks/index.ts';
import { paintVeil } from './veil.ts';
import { solidSlices } from './paintSolids.ts';
import { paintAll, type Slices } from './slices.ts';
import {
  nearness,
  projectorOf,
  type MapFrame,
  type MapView,
  type Projector,
} from './projection.ts';
import type { CityDrawing } from './types.ts';

export interface PaintOptions {
  readonly view: MapView;
  readonly frame: MapFrame;
  readonly palette: MapPalette;
  readonly drawing: CityDrawing;
  /** No station names: the map is on its way out to where the districts say theirs. */
  readonly unnamed?: boolean;
  /** Leaves out what moves of the landmarks: a live canvas above this one carries it. */
  readonly stillOnly?: boolean;
}

/** The landmarks in view, the furthest first. */
const marksOf = (p: Projector, frame: MapFrame, drawing: CityDrawing) =>
  landmarksShown(drawing.districts, p.view.scale, frame)
    .map((district) => ({ id: district.id, at: landmarkAt(district) }))
    .sort((a, b) => nearness(p, a.at.x, a.at.z) - nearness(p, b.at.x, b.at.z));

/** A landmark somebody tapped, and how many seconds ago. */
export interface Tapped {
  readonly id: string;
  readonly age: number;
}

/** What moves of the landmarks, through the view the still picture was painted in. */
export function paintLandmarkLife(
  ctx: CanvasRenderingContext2D,
  options: Pick<PaintOptions, 'view' | 'frame' | 'palette' | 'drawing'>,
  seconds: number,
  tapped: Tapped | null,
): void {
  const p = projectorOf(options.view, options.frame);
  for (const { id, at } of marksOf(p, options.frame, options.drawing)) {
    const moment = { seconds, tapped: tapped?.id === id ? tapped.age : null };
    paintLandmarkMoving(ctx, p, id, at, options.palette, moment);
    if (id !== 'waterfront') continue;
    const lantern = pointOf(p, id, at, [0, 34, 0]);
    if (lantern !== null) paintBeam(ctx, p, lantern, options.palette, seconds);
  }
}

export function paintCity(ctx: CanvasRenderingContext2D, options: PaintOptions): void {
  paintAll(citySlices(ctx, options));
}

/** The same picture, a few strokes at a time (`slices.ts`). */
export function* citySlices(ctx: CanvasRenderingContext2D, options: PaintOptions): Slices {
  const { frame, drawing, palette } = options;
  const p = projectorOf(options.view, frame);
  yield* groundSlices(ctx, p, frame, drawing, palette);
  yield;
  if (options.unnamed !== true) paintStreetNames(ctx, p, frame, drawing, palette);
  yield* solidSlices(ctx, p, frame, drawing, palette);
  yield;
  paintStops(ctx, p, drawing, palette);
  /* Over it all, the mist on what is shut; and out of it, the landmarks. */
  if (freeWidth(frame) >= ROOM_PX)
    for (const district of drawing.districts)
      if (district.state !== 'open') paintVeil(ctx, p, district, palette);
  if (freeWidth(frame) >= ROOM_PX) {
    yield;
    paintNight(ctx, p, frame, drawing, palette);
    yield;
    paintRiverLight(ctx, p, frame, drawing, palette);
  }
  const stillOnly = options.stillOnly === true;
  for (const { id, at } of marksOf(p, frame, drawing)) {
    yield;
    paintLandmark(ctx, p, id, at, palette, { stillOnly });
  }
  if (options.unnamed !== true) paintStationNames(ctx, p, frame, drawing, palette);
}
