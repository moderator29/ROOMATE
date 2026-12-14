/**
 * The map's camera: where it looks, how close, and which level that is.
 *
 * Pure arithmetic, so it is tested without a browser. The camera is a centre
 * in city metres and a scale in screen pixels per metre. The level is read
 * off how many metres the visible map spans, so pinching in from the city
 * walks through the district into the street without a button, and the level
 * buttons are just shortcuts to the same scales.
 *
 * The visible map is the screen minus the side sheet: a fit centres what it
 * frames in the part of the screen a player can actually see.
 */

import type { CityPoint } from '@roomate/sim';

export type MapLevelId = 'city' | 'district' | 'local' | 'destination';

export interface MapCamera {
  readonly cx: number;
  readonly cz: number;
  /** Screen pixels per metre. */
  readonly scale: number;
}

export interface MapViewport {
  readonly width: number;
  readonly height: number;
  /** Pixels covered by the side sheet on the left. */
  readonly inset: number;
}

export interface MapBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** The span of metres across the visible map at which each level begins. */
export const LEVEL_SPAN_M = {
  city: 700,
  district: 170,
  local: 70,
} as const;

/** The closest and the furthest the camera goes, as metres across the view. */
const NEAREST_SPAN_M = 24;
const FURTHEST_SPAN_M = 3200;

function visibleWidth(viewport: MapViewport): number {
  return Math.max(1, viewport.width - viewport.inset);
}

export function spanOf(camera: MapCamera, viewport: MapViewport): number {
  return visibleWidth(viewport) / camera.scale;
}

export function levelOf(camera: MapCamera, viewport: MapViewport): MapLevelId {
  const span = spanOf(camera, viewport);
  if (span >= LEVEL_SPAN_M.city) return 'city';
  if (span >= LEVEL_SPAN_M.district) return 'district';
  if (span >= LEVEL_SPAN_M.local) return 'local';
  return 'destination';
}

/** The screen point a city point is drawn at. */
export function toScreen(camera: MapCamera, viewport: MapViewport, point: CityPoint): CityPoint {
  const centreX = viewport.inset + visibleWidth(viewport) / 2;
  return {
    x: centreX + (point.x - camera.cx) * camera.scale,
    z: viewport.height / 2 + (point.z - camera.cz) * camera.scale,
  };
}

/** The city point under a screen point. */
export function toCity(camera: MapCamera, viewport: MapViewport, screen: CityPoint): CityPoint {
  const centreX = viewport.inset + visibleWidth(viewport) / 2;
  return {
    x: camera.cx + (screen.x - centreX) / camera.scale,
    z: camera.cz + (screen.z - viewport.height / 2) / camera.scale,
  };
}

function clampScale(scale: number, viewport: MapViewport): number {
  const width = visibleWidth(viewport);
  return Math.min(width / NEAREST_SPAN_M, Math.max(width / FURTHEST_SPAN_M, scale));
}

/**
 * A camera that frames these bounds in the visible map, with a margin in
 * pixels, and optionally more room along the top for the controls there.
 */
export function fitBounds(
  bounds: MapBounds,
  viewport: MapViewport,
  margin = 24,
  top = 0,
): MapCamera {
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const depth = Math.max(1, bounds.maxZ - bounds.minZ);
  const scale = clampScale(
    Math.min(
      (visibleWidth(viewport) - margin * 2) / width,
      (viewport.height - margin * 2 - top) / depth,
    ),
    viewport,
  );
  return {
    cx: (bounds.minX + bounds.maxX) / 2,
    cz: (bounds.minZ + bounds.maxZ) / 2 - top / 2 / scale,
    scale,
  };
}

/** A camera centred here, spanning this many metres across the visible map. */
export function frameAt(point: CityPoint, spanM: number, viewport: MapViewport): MapCamera {
  return { cx: point.x, cz: point.z, scale: clampScale(visibleWidth(viewport) / spanM, viewport) };
}

/** Zoom by a factor about a screen point, which stays under the finger. */
export function zoomAbout(
  camera: MapCamera,
  viewport: MapViewport,
  factor: number,
  screen: CityPoint,
): MapCamera {
  const before = toCity(camera, viewport, screen);
  const scale = clampScale(camera.scale * factor, viewport);
  const moved = { ...camera, scale };
  const after = toCity(moved, viewport, screen);
  return { cx: camera.cx + before.x - after.x, cz: camera.cz + before.z - after.z, scale };
}

/** Drag by screen pixels, kept within the bounds so the map never runs off into nothing. */
export function panBy(camera: MapCamera, dx: number, dz: number, within: MapBounds): MapCamera {
  const cx = camera.cx - dx / camera.scale;
  const cz = camera.cz - dz / camera.scale;
  return {
    cx: Math.min(within.maxX, Math.max(within.minX, cx)),
    cz: Math.min(within.maxZ, Math.max(within.minZ, cz)),
    scale: camera.scale,
  };
}

/** Bounds round a set of points, grown by a margin in metres. */
export function boundsAround(points: readonly CityPoint[], margin: number): MapBounds {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  if (!Number.isFinite(minX)) return { minX: -margin, maxX: margin, minZ: -margin, maxZ: margin };
  return { minX: minX - margin, maxX: maxX + margin, minZ: minZ - margin, maxZ: maxZ + margin };
}

/** Eased step from one camera to another, t from 0 to 1, scale eased in log space. */
export function blendCamera(from: MapCamera, to: MapCamera, t: number): MapCamera {
  const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const scale = Math.exp(Math.log(from.scale) + (Math.log(to.scale) - Math.log(from.scale)) * k);
  return { cx: from.cx + (to.cx - from.cx) * k, cz: from.cz + (to.cz - from.cz) * k, scale };
}
