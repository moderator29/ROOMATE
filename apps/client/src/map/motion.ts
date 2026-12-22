/**
 * How the map's view moves: dragging, pinching, throwing, leaning and
 * framing, as arithmetic on a `MapView`. Tested without a browser; the
 * engine (`ui/mapEngine.ts`) only decides when.
 */

import type { CityPoint } from '@roomate/sim';
import type { Box } from './draw/shapes.ts';
import {
  projectorOf,
  screenX,
  screenY,
  toGround,
  toScreen,
  type MapFrame,
  type MapView,
  type ScreenPoint,
} from './draw/projection.ts';

export type MapLevelId = 'city' | 'district' | 'local' | 'destination';

/** How the map stands: turned so a building shows two sides, leaning by how close it is. */
export const MAP_BEARING = (14 * Math.PI) / 180;
const DEGREE = Math.PI / 180;

export const MAP_LIMITS = {
  /** Pixels a metre: the furthest and the closest. */
  far: 0.13,
  near: 9,
  /** A finger may pull this far past a limit, as a share, and it eases back. */
  give: 0.16,
  /** The lean at the far and near ends, and how far fingers may change it. */
  leanFar: 28 * DEGREE,
  leanNear: 52 * DEGREE,
  leanGive: 26 * DEGREE,
  leanLeast: 0,
  leanMost: 64 * DEGREE,
  /** Metres the middle of the map may wander past the city. */
  wander: 260,
} as const;

/** Metres across the free screen at which each level begins. */
export const LEVEL_SPAN_M = { city: 760, district: 240, local: 92 } as const;

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

export const freeWidth = (frame: MapFrame): number =>
  Math.max(1, frame.width - frame.left - frame.right);
export const freeHeight = (frame: MapFrame): number =>
  Math.max(1, frame.height - frame.top - frame.bottom);

/** The lean that suits a scale: flatter over the city, lower down in a street. */
export function leanAt(scale: number, extra = 0): number {
  const t = clamp(Math.log(scale / 0.3) / Math.log(4 / 0.3), 0, 1);
  const eased = t * t * (3 - 2 * t);
  return clamp(
    MAP_LIMITS.leanFar + (MAP_LIMITS.leanNear - MAP_LIMITS.leanFar) * eased + extra,
    MAP_LIMITS.leanLeast,
    MAP_LIMITS.leanMost,
  );
}

export function levelOf(view: MapView, frame: MapFrame): MapLevelId {
  /* The shorter side decides, so the same street is a street on every screen. */
  const span = Math.min(freeWidth(frame), freeHeight(frame)) / view.scale;
  if (span >= LEVEL_SPAN_M.city) return 'city';
  if (span >= LEVEL_SPAN_M.district) return 'district';
  if (span >= LEVEL_SPAN_M.local) return 'local';
  return 'destination';
}

/** The view after a drag: the ground stays under the finger. */
export function panView(view: MapView, frame: MapFrame, dx: number, dy: number): MapView {
  const p = projectorOf(view, frame);
  const middle = toScreen(p, { x: view.cx, z: view.cz });
  const next = toGround(p, { x: middle.x - dx, y: middle.y - dy });
  return { ...view, cx: next.x, cz: next.z };
}

/** Zoomed and leaned about a screen point, whose ground stays where it was. */
export function zoomView(
  view: MapView,
  frame: MapFrame,
  scale: number,
  tilt: number,
  at: ScreenPoint,
): MapView {
  const held = toGround(projectorOf(view, frame), at);
  const next = { ...view, scale, tilt };
  const moved = toScreen(projectorOf(next, frame), held);
  return panView(next, frame, at.x - moved.x, at.y - moved.y);
}

/** A scale pulled past its limits comes back softer the further it goes. */
export function giveScale(scale: number): number {
  const { far, near, give } = MAP_LIMITS;
  if (scale < far) return far * (1 - give * (1 - scale / far));
  if (scale > near) return near * (1 + give * (1 - near / scale));
  return scale;
}

export const holdScale = (scale: number): number => clamp(scale, MAP_LIMITS.far, MAP_LIMITS.near);

export function holdCentre(view: MapView, within: Box): MapView {
  const { wander } = MAP_LIMITS;
  return {
    ...view,
    cx: clamp(view.cx, within.minX - wander, within.maxX + wander),
    cz: clamp(view.cz, within.minZ - wander, within.maxZ + wander),
  };
}

/** The view that frames these points in the free screen, with a margin in pixels. */
export function fitView(
  points: readonly CityPoint[],
  frame: MapFrame,
  options: { readonly margin?: number; readonly bearing?: number; readonly closest?: number } = {},
): MapView {
  const { margin = 24, bearing = MAP_BEARING, closest = MAP_LIMITS.near } = options;
  let view: MapView = { cx: 0, cz: 0, scale: 1, bearing, tilt: leanAt(1) };
  /* The lean follows the scale and the scale follows the lean: three turns settle it. */
  for (let turn = 0; turn < 3; turn += 1) {
    const p = projectorOf({ ...view, cx: 0, cz: 0, scale: 1 }, { ...frame, left: 0, right: 0 });
    const xs = points.map((point) => screenX(p, point.x, point.z));
    const ys = points.map((point) => screenY(p, point.x, point.z));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const scale = clamp(
      Math.min(
        (freeWidth(frame) - margin * 2) / Math.max(1, maxX - minX),
        (freeHeight(frame) - margin * 2) / Math.max(1, maxY - minY),
      ),
      MAP_LIMITS.far,
      closest,
    );
    const middle = toGround(p, { x: (minX + maxX) / 2, y: (minY + maxY) / 2 });
    view = { cx: middle.x, cz: middle.z, scale, bearing, tilt: leanAt(scale) };
  }
  return view;
}

/** A view centred here, this many metres across the shorter side of the free screen. */
export function viewAt(point: CityPoint, spanM: number, frame: MapFrame): MapView {
  const scale = holdScale(Math.min(freeWidth(frame), freeHeight(frame)) / spanM);
  return { cx: point.x, cz: point.z, scale, bearing: MAP_BEARING, tilt: leanAt(scale) };
}

/** Part way from one view to another, t from 0 to 1 and already eased. */
export function blendView(from: MapView, to: MapView, t: number): MapView {
  const scale = Math.exp(Math.log(from.scale) + Math.log(to.scale / from.scale) * t);
  /* The centre keeps pace with the zoom, so a flight in lands on its place instead of sliding. */
  const run =
    Math.abs(to.scale - from.scale) < 1e-6
      ? t
      : (1 / from.scale - 1 / scale) / (1 / from.scale - 1 / to.scale);
  return {
    cx: from.cx + (to.cx - from.cx) * run,
    cz: from.cz + (to.cz - from.cz) * run,
    scale,
    bearing: from.bearing + (to.bearing - from.bearing) * t,
    tilt: from.tilt + (to.tilt - from.tilt) * t,
  };
}

/** Speed left in a thrown map after `ms`: it has run out in about half a second. */
export const throwLeft = (speed: number, ms: number): number => speed * Math.exp(-ms / 210);

/** A calm start and a calm stop, for anything that travels. */
export const travelEase = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
/** Away at once and a soft landing, for anything that answers a finger. */
export const settleEase = (t: number): number => 1 - (1 - t) ** 4;
