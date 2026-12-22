/**
 * One landmark a district: tall, a little absurd, and larger than life, so the
 * city can be read with its names hidden. Each is made of what its district
 * has today or what its plan promises (`docs/world/DISTRICTS-PLAN.md`), and
 * built like everything else that stands in the city (`models.ts`).
 */

import type { MapPalette } from '../colours.ts';
import type { Projector } from '../projection.ts';
import type { CityPoint } from '../types.ts';
import { landmarkPx } from './anchors.ts';
import type { Model } from './build.ts';
import { MODELS } from './models.ts';
import { paintModel, sizeOf, type ModelSize } from './paintModel.ts';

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

/** Stands a landmark in the city with the front of its foot at a place. */
export function paintLandmark(
  ctx: CanvasRenderingContext2D,
  p: Projector,
  id: string,
  at: CityPoint,
  palette: MapPalette,
  /** Pixels tall, for a portrait of it; the city's own size when it is left out. */
  tall = landmarkPx(p.view.scale, id),
): void {
  const landmark = builtOf(id);
  if (landmark === null) return;
  const { model, size } = landmark;
  /* As tall as a landmark is on this screen, or as wide where it is wider than tall. */
  const metres = tall / (Math.max(size.tall, size.wide * 0.9) * p.view.scale);
  const foot = { x: at.x - size.middle * metres, z: at.z - size.front * metres };
  paintModel(ctx, p, model, foot, metres, palette);
}
