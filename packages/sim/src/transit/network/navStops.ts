/**
 * The Tailway's stations, stops and piers as the map's `NavStop`s
 * (`docs/design/MAP.md` §2.5), so Lane 15's registry lists them.
 *
 * Each serves its district's place. A stop whose district is not yet a place
 * in the world (`TAILWAY_DISTRICTS[].place` unset), or which the network
 * itself lists, is drawn as listed: named with its own line, dimmed, never
 * offered. The Loop's kerbs are already joined by `loopStops`, so they are
 * left out here rather than declared twice.
 */

import {
  LOOP_ROUTE,
  SEED_CITY,
  TAILWAY_DISTRICTS,
  TAILWAY_LINES,
  TAILWAY_STOPS,
} from '@roomate/content';
import type { NavStop } from '../../navigation/registry.js';

const LOOP_KERBS = new Set(LOOP_ROUTE.stops.map((kerb) => kerb.id));

export function tailwayNavStops(): readonly NavStop[] {
  return TAILWAY_STOPS.filter((stop) => !LOOP_KERBS.has(stop.id)).map((stop): NavStop => {
    const district = TAILWAY_DISTRICTS.find((d) => d.id === stop.district);
    const lines = TAILWAY_LINES.filter((line) => line.stops.includes(stop.id));
    return {
      id: stop.id,
      name: stop.name,
      place: district?.place ?? SEED_CITY,
      at: stop.at,
      lines: lines.map((line) => line.id),
      mode: lines[0]?.mode ?? 'bus',
      line: stop.line,
      listed: stop.status === 'listed' || district?.place === undefined,
    };
  });
}
