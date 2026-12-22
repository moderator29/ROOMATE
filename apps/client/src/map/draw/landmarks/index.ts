/**
 * One landmark a district: tall, a little absurd, and larger than life, so the
 * city can be read with its names hidden. Each is made of what its district
 * has today or what its plan promises (`docs/world/DISTRICTS-PLAN.md`), and
 * built like everything else that stands in the city (`models.ts`).
 */

import type { MapPalette } from '../colours.ts';
import { liftOf } from '../paintSolids.ts';
import { screenX, screenY, type Projector } from '../projection.ts';
import type { CityPoint } from '../types.ts';
import { landmarkPx } from './anchors.ts';
import type { Model, Moment, V3 } from './build.ts';
import { MODELS } from './models.ts';
import { paintModel, paintMoving, sizeOf, type ModelSize } from './paintModel.ts';

interface Built {
  readonly model: Model;
  readonly size: ModelSize;
}

const built = new Map<string, Built>();

function builtOf(id: string): Built | null {
  const held = built.get(id);
  if (held !== undefined) return held;
  const model = MODELS[id]?.();
  if (model === undefined) return null;
  const made = { model, size: sizeOf(model) };
  built.set(id, made);
  return made;
}

/** Where it stands, and how large, with the front of its foot at a place. */
function placed(p: Projector, { size }: Built, at: CityPoint, tall: number) {
  /* As tall as a landmark is on this screen, or as wide where it is wider than tall. */
  const metres = tall / (Math.max(size.tall, size.wide * 0.9) * p.view.scale);
  const foot = { x: at.x - size.middle * metres, z: at.z - size.front * metres };
  return { p, foot, size: metres };
}

/** Where a point of a standing landmark is on the screen: its lantern, its clock. */
export function pointOf(
  p: Projector,
  id: string,
  at: CityPoint,
  [x, y, z]: V3,
): { readonly x: number; readonly y: number } | null {
  const landmark = builtOf(id);
  if (landmark === null) return null;
  const { size, foot } = placed(p, landmark, at, landmarkPx(p.view.scale, id));
  const [east, south] = [foot.x + x * size, foot.z + z * size];
  const lift = liftOf(p.view.scale)(10) / 10;
  return { x: screenX(p, east, south), y: screenY(p, east, south, y * size * lift) };
}

/** How far over its foot the top of it is on the screen, in pixels. */
export function headOf(id: string, scale: number): number {
  const landmark = builtOf(id);
  if (landmark === null) return 0;
  const { tall, wide } = landmark.size;
  return (landmarkPx(scale, id) * tall) / Math.max(tall, wide * 0.9);
}

export interface LandmarkOptions {
  /** Pixels tall, for a portrait of it; the city's own size when it is left out. */
  readonly tall?: number;
  /** Leaves out what moves, for a canvas above this one to carry. */
  readonly stillOnly?: boolean;
}

/** Stands a landmark in the city with the front of its foot at a place. */
export function paintLandmark(
  ctx: CanvasRenderingContext2D,
  p: Projector,
  id: string,
  at: CityPoint,
  palette: MapPalette,
  { tall = landmarkPx(p.view.scale, id), stillOnly = false }: LandmarkOptions = {},
): void {
  const landmark = builtOf(id);
  if (landmark === null) return;
  paintModel(ctx, landmark.model, { ...placed(p, landmark, at, tall), palette }, stillOnly);
}

/** What moves of a landmark, at one moment, over the picture that left it out. */
export function paintLandmarkMoving(
  ctx: CanvasRenderingContext2D,
  p: Projector,
  id: string,
  at: CityPoint,
  palette: MapPalette,
  moment: Moment,
): void {
  const landmark = builtOf(id);
  if (landmark?.model.moving === undefined) return;
  const tall = landmarkPx(p.view.scale, id);
  paintMoving(ctx, landmark.model, { ...placed(p, landmark, at, tall), palette }, moment);
}
