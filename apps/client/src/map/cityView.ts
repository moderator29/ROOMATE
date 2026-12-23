/**
 * How the map frames the city: the view it opens on and comes back to.
 *
 * Held upright, the city fills the screen between the keys and the sheet, and
 * the country only shows at its edges; a district at the side may run off a
 * little. The far-off airport joins the picture where the screen is wide.
 */

import { GREEN_PLAN, SEED_CITY, THE_GREEN } from '@roomate/content';
import type { CityPoint } from '@roomate/sim';
import type { MapFrame, MapView } from './draw/projection.ts';
import { cityDrawing } from './draw/city.ts';
import { boxOf } from './draw/shapes.ts';
import { greenOrigin } from './greenGate.ts';
import { fitView } from './motion.ts';
import { REGISTRY, recordOf } from './registry.ts';

/** Metres past which a district is a signpost at the edge, not part of the first picture. */
const CITY_REACH_M = 800;
/** Pixels the upright city stands left of the middle, so no landmark is cut at the right. */
const EAST_PX = 13;

export const districtRecords = REGISTRY.records.filter(
  (record) => record.kind === 'district' && record.city === SEED_CITY,
);

/** A district's corners, or a share of the way out to them when it may run off the edge. */
export function cornersOf(place: string, share = 0.86): readonly CityPoint[] {
  const record = recordOf(place);
  const size = REGISTRY.places.get(place)?.size;
  if (record === null || size === undefined) return [];
  const box = boxOf(record.point.x, record.point.z, size.width * share, size.depth * share);
  return [
    { x: box.minX, z: box.minZ },
    { x: box.maxX, z: box.minZ },
    { x: box.maxX, z: box.maxZ },
    { x: box.minX, z: box.maxZ },
  ];
}

/** What a map shows of a district up close: the park is its lake, not the gate its roads meet at. */
export function closeUpOf(place: string): readonly CityPoint[] {
  if (place !== THE_GREEN) return cornersOf(place);
  const { x, z } = greenOrigin();
  const { minX, maxX, minZ, maxZ } = GREEN_PLAN.bounds;
  return [
    { x: x + minX, z: z + minZ },
    { x: x + maxX, z: z + maxZ },
  ];
}

/** The city as a player thinks of it; a far-off airport joins it where the screen is wide enough. */
export function cityView(frame: MapFrame): MapView {
  const wide = (frame.width - frame.left - frame.right) / Math.max(1, frame.height) > 1.25;
  const points = districtRecords
    .filter((record) => wide || Math.hypot(record.point.x, record.point.z) < CITY_REACH_M)
    .flatMap((record) => cornersOf(record.place, wide ? 0.9 : 0.16));
  const view = fitView(points, frame, { margin: wide ? 26 : 10 });
  /* Upright, the east of the city is the busy side: it stands a little left of the middle. */
  return wide ? view : { ...view, cx: view.cx + EAST_PX / view.scale };
}

/** The ground the map may be moved over. */
export const CITY_WITHIN = (() => {
  const points = districtRecords.flatMap((record) => cornersOf(record.place));
  const xs = points.map((point) => point.x);
  const zs = points.map((point) => point.z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
})();

/** Metres across a view of one place: a shop front fills it, and a terminal is seen whole. */
export function placeSpan(place: string, least: number): number {
  const { solids } = cityDrawing();
  const groups = new Set(
    solids.flatMap((s) => (s.place === place && s.group !== null ? [s.group] : [])),
  );
  const walls = solids.filter(
    (solid) => solid.place === place || (solid.group !== null && groups.has(solid.group)),
  );
  if (walls.length === 0) return least;
  const reach = (
    from: (solid: (typeof walls)[number]) => number,
    size: 'width' | 'depth',
  ): number =>
    Math.max(...walls.map((solid) => from(solid) + solid[size] / 2)) -
    Math.min(...walls.map((solid) => from(solid) - solid[size] / 2));
  return Math.max(
    least,
    reach((solid) => solid.x, 'width') * 0.7,
    reach((solid) => solid.z, 'depth'),
  );
}
