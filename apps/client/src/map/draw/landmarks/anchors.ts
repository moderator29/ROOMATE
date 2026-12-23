/** Where each district's landmark stands, and whether a view has room for it. */

import { freeWidth } from '../../motion.ts';
import type { MapFrame } from '../projection.ts';
import type { CityPoint, DrawnDistrict } from '../types.ts';

/** Metres from the district's middle to the landmark's foot, where the middle is taken. */
const ASIDE: Readonly<Record<string, CityPoint>> = {
  /* Clear of the player's own door, beside the hall. */
  'market-row': { x: -160, z: 92 },
  'tower-quay': { x: -40, z: 62 },
  'ring-road': { x: -20, z: 34 },
  'silk-walk': { x: -20, z: -14 },
  lampside: { x: -66, z: -44 },
  'old-lanes': { x: -4, z: 46 },
  'the-green': { x: 98, z: 30 },
  waterfront: { x: -132, z: 66 },
  larkhill: { x: 0, z: 40 },
  hillcrest: { x: -20, z: 14 },
  'villa-estate': { x: 0, z: 40 },
  'airport-edge': { x: 0, z: 60 },
  glasswharf: { x: -14, z: 4 },
};

/** A map smaller than this has no room for signs or words: a car's, or a corner's. */
export const ROOM_PX = 300;

export function landmarkAt(district: DrawnDistrict): CityPoint {
  const aside = ASIDE[district.id] ?? { x: 0, z: 0 };
  return { x: district.centre.x + aside.x, z: district.centre.z + aside.z };
}

/** From here in, an open district shows its own buildings and needs no sign. */
const LANDMARKS_UNTIL = 1.5;

/** The districts that show a landmark in this view. */
export const landmarksShown = (
  districts: readonly DrawnDistrict[],
  scale: number,
  frame: MapFrame,
): readonly DrawnDistrict[] =>
  freeWidth(frame) < ROOM_PX
    ? []
    : districts.filter((district) => district.state !== 'open' || scale < LANDMARKS_UNTIL);

/** What stands among real towers has to stand over them. */
const TALLER: Readonly<Record<string, number>> = {
  'tower-quay': 1.36,
  hillcrest: 1.16,
  lampside: 1.14,
};

/** How tall a landmark stands on the screen: large from afar, then growing slower than the city. */
export const landmarkPx = (scale: number, id = ''): number =>
  Math.max(36, Math.min(112, 43 * (scale / 0.3) ** 0.62)) * (TALLER[id] ?? 1);

/** The screen a landmark takes up, for words to keep off: left, right, top and foot. */
export function landmarkBox(
  foot: { readonly x: number; readonly y: number },
  scale: number,
  id: string,
) {
  const tall = landmarkPx(scale, id);
  const half = landmarkPx(scale) * 0.46;
  return { x0: foot.x - half, x1: foot.x + half, y0: foot.y - tall, y1: foot.y };
}
