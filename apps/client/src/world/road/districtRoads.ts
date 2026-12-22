/**
 * A district's roads, laid out once.
 *
 * Five things on a street start from the same road plan: the roads
 * themselves, the lights, the crowd's crossings, the snow on the kerbs and
 * the shops' pavement. It is a third of a second's work on a slow phone, and
 * each used to do it again at the door. Kept by the district's own list of
 * streets, which a layout dressed for the kit still shares with the plain one.
 */

import type { DistrictLayout } from '@roomate/world';
import { districtRoadNetwork } from './districtNetwork.ts';
import { layoutRoads, type RoadLayout } from './layout.ts';

const made = new WeakMap<DistrictLayout['streets'], RoadLayout>();

export function districtRoads(layout: DistrictLayout): RoadLayout {
  const known = made.get(layout.streets);
  if (known !== undefined) return known;
  const roads = layoutRoads(districtRoadNetwork(layout));
  made.set(layout.streets, roads);
  return roads;
}
