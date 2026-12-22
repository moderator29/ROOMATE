/** Where each district's landmark stands, and whether a view has room for it. */

import { freeWidth } from '../../motion.ts';
import type { MapFrame } from '../projection.ts';
import type { CityPoint, DrawnDistrict } from '../types.ts';

/** Metres from the district's middle to the landmark's foot, where the middle is taken. */
const ASIDE: Readonly<Record<string, CityPoint>> = {
  /* Clear of the player's own door, beside the hall. */
  'market-row': { x: -138, z: 86 },
  'tower-quay': { x: -24, z: 62 },
  'ring-road': { x: -20, z: 34 },
  'silk-walk': { x: -20, z: -14 },
  lampside: { x: -52, z: -44 },
  'old-lanes': { x: -20, z: 46 },
  'the-green': { x: 52, z: 30 },
  waterfront: { x: -104, z: 74 },
  larkhill: { x: 0, z: 40 },
  hillcrest: { x: -20, z: 14 },
  'villa-estate': { x: 0, z: 40 },
  'airport-edge': { x: 0, z: 60 },
  glasswharf: { x: 8, z: 4 },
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

/** How tall a landmark stands on the screen: large from afar, then growing slower than the city. */
export const landmarkPx = (scale: number): number =>
  Math.max(38, Math.min(112, 45 * (scale / 0.3) ** 0.62));
