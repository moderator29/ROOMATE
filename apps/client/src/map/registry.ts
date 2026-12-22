/**
 * The destination registry as the client holds it: built once from the
 * content, with the doors and streets of the district the game generates.
 *
 * The map lists, measures and searches through this; travel ends at the same
 * doors. Nothing here is a second list: every record is `buildRegistry`'s
 * join of `SEED_PLACES` and `DESTINATIONS` (`docs/design/MAP.md`).
 */

import { INTERIORS, SEED_DISTRICT, THE_GREEN, TRAVEL_MODES } from '@roomate/content';
import {
  ancestorOfKind,
  buildRegistry,
  cityPointOf,
  defaultRegistryInput,
  kindOfId,
  type CityPoint,
  type DestinationRecord,
  type RegistryInput,
} from '@roomate/sim';
import { districtDoors, districtStreets } from '@roomate/world';
import { greenOrigin } from './greenGate.ts';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';

/** Every door the generator laid in Market Row, in district metres. */
export const DOORS = districtDoors(MARKET_ROW_LAYOUT);

/**
 * The places as they can be stood in. In a district that is not open there is
 * no street laid, so a square or a walk in it is on the plan with the rest,
 * whatever its own row says; only a room that is built can be open there.
 */
function standable(input: RegistryInput): RegistryInput {
  const statuses = new Map(input.places.map((place) => [place.id, place.status]));
  return {
    ...input,
    places: input.places.map((place) => {
      const district = ancestorOfKind(place.id, 'district');
      const outdoors = !(place.id in INTERIORS) && place.id !== district;
      const shut = district !== null && statuses.get(district) !== 'open';
      return shut && outdoors && place.status === 'open'
        ? { ...place, status: 'listed' as const }
        : place;
    }),
  };
}

export const REGISTRY = buildRegistry(standable(defaultRegistryInput(DOORS)));

const MARKET_ROW_ORIGIN = cityPointOf(REGISTRY.places, SEED_DISTRICT);

/** Market Row's streets in city metres: the walking network. */
export const STREETS = districtStreets(MARKET_ROW_LAYOUT, MARKET_ROW_ORIGIN);

/** Walking pace, from the one travel table. */
export const WALK_KPH = TRAVEL_MODES.find((mode) => mode.kind === 'walk')?.speedKph ?? 4.6;

/** A record by id, or null. */
export function recordOf(id: string): DestinationRecord | null {
  return REGISTRY.byId.get(id) ?? null;
}

/**
 * Where the player stands, in city metres.
 *
 * Out on a district's street, it is their own position on it. Inside a
 * building it is that building's street door, which is where any walk from
 * here really starts. Anywhere the world has no door for, the place's centre.
 */
export function playerPoint(
  place: string,
  local: { readonly x: number; readonly z: number } | null,
): CityPoint {
  if (kindOfId(place) === 'district' && local !== null) {
    const origin = place === THE_GREEN ? greenOrigin() : cityPointOf(REGISTRY.places, place);
    return { x: origin.x + local.x, z: origin.z + local.z };
  }
  const parts = place.split('/');
  for (let depth = parts.length; depth > 0; depth -= 1) {
    const step = parts.slice(0, depth).join('/');
    const door = DOORS.get(step);
    if (door === undefined) continue;
    const district = ancestorOfKind(step, 'district');
    const origin = district === null ? { x: 0, z: 0 } : cityPointOf(REGISTRY.places, district);
    return { x: origin.x + door.x, z: origin.z + door.z };
  }
  return cityPointOf(REGISTRY.places, place);
}

/** The city the player is in, for keeping nearby lists on this coast. */
export function cityOf(place: string): string | null {
  return ancestorOfKind(place, 'city');
}
