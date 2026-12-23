/**
 * Where a raccoon can really walk, and the line a car takes across the city.
 *
 * Each street that is built is its own network: Market Row and Tower Quay are
 * separate places with no pavement between them, so a walk is offered only
 * where both ends are on the same one. Between places there is a ride.
 */

import { TOWER_QUAY, TOWER_QUAY_ROADS } from '@roomate/content';
import {
  cityPointOf,
  walkRoute,
  type CityPoint,
  type StreetNetwork,
  type WalkRoute,
} from '@roomate/sim';
import { cityDrawing } from './draw/city.ts';
import { alongRoads, roadNet, type RoadNet } from './draw/roadLine.ts';
import type { RoadRank } from './draw/types.ts';
import { REGISTRY, STREETS } from './registry.ts';

/** The ranks wide enough to carry a taxi across the city. */
const BY_CAR: ReadonlySet<RoadRank> = new Set<RoadRank>(['avenue', 'main', 'street']);
const NO_STREETS: StreetNetwork = { lines: [], reachM: 0 };

function towerQuay(): StreetNetwork {
  const origin = cityPointOf(REGISTRY.places, TOWER_QUAY);
  const nodes = new Map(TOWER_QUAY_ROADS.nodes.map((node) => [node.id, node]));
  return {
    /* The quay is open ground down to the water: its walk stands further off a kerb. */
    reachM: 60,
    lines: TOWER_QUAY_ROADS.segments.flatMap((road) => {
      const ends = [nodes.get(road.from), ...road.via, nodes.get(road.to)];
      return ends.slice(1).flatMap((to, k) => {
        const from = ends[k];
        return from === undefined || to === undefined
          ? []
          : [
              {
                from: { x: origin.x + from.x, z: origin.z + from.z },
                to: { x: origin.x + to.x, z: origin.z + to.z },
              },
            ];
      });
    }),
  };
}

let networks: readonly StreetNetwork[] | null = null;

/** The streets this point stands on, or none: inside the airport there are none to walk. */
export function streetsAt(point: CityPoint): StreetNetwork {
  networks ??=
    REGISTRY.places.get(TOWER_QUAY)?.status === 'open' ? [STREETS, towerQuay()] : [STREETS];
  return (
    networks.find((network) => walkRoute(network, point, point).basis === 'street') ?? NO_STREETS
  );
}

/** The walk between two points: `basis` is `street` only where there is a real one. */
export const walkBetween = (from: CityPoint, to: CityPoint): WalkRoute =>
  walkRoute(streetsAt(from), from, to);

let plan: RoadNet | null = null;

/** The line a ride by road is drawn along (`draw/roadLine.ts`). */
export function roadLine(from: CityPoint, to: CityPoint): readonly CityPoint[] {
  plan ??= roadNet(cityDrawing().roads.filter((road) => BY_CAR.has(road.rank)));
  return alongRoads(plan, from, to);
}
