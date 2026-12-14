/**
 * Nearby first, search and filters: how a player finds a destination.
 *
 * Directive §9F: "The map and discovery system should prioritise nearby
 * destinations based on the player's current position." Every list the map
 * shows comes through `discover`, which measures each destination from where
 * the player stands (to its door when it has one), keeps what the filter and
 * the search allow, and sorts the nearest first. Areas (cities, districts)
 * are never mixed into a nearby list: they are opened, not walked to.
 */

import { PLACE_CATEGORY_LABEL, PLACE_PURPOSES, type PlaceCategory } from '@roomate/content';
import { minutesAtSpeed, walkRoute, type DistanceBasis, type StreetNetwork } from './distance.js';
import type { CityPoint } from './places.js';
import type { DestinationRecord, Registry } from './registry.js';

export interface Measured {
  readonly record: DestinationRecord;
  readonly metres: number;
  /** Sim minutes on foot at the walking speed given. */
  readonly walkMinutes: number;
  readonly basis: DistanceBasis;
}

export interface DiscoverQuery {
  readonly from: CityPoint;
  /** Only this city's destinations: a nearby list never spans the coast. */
  readonly city: string | null;
  readonly filter?: PlaceCategory | null;
  readonly search?: string;
  /** Include `listed` and `closed` places, drawn dimmed. Default true. */
  readonly includeUnavailable?: boolean;
  readonly limit?: number;
}

/** Where a destination is arrived at: its door, or its centre. */
export function arrivalPointOf(record: DestinationRecord): CityPoint {
  return record.door ?? record.point;
}

export function measure(
  record: DestinationRecord,
  from: CityPoint,
  network: StreetNetwork | null,
  walkKph: number,
): Measured {
  const route = walkRoute(network, from, arrivalPointOf(record));
  return {
    record,
    metres: route.metres,
    walkMinutes: minutesAtSpeed(route.metres, walkKph),
    basis: route.basis,
  };
}

function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * How well a destination matches a search, 0 for not at all.
 *
 * A name that starts with the words scores highest, then a name that holds
 * them, then the category, the district, the activities and the keywords.
 * Every word typed must match somewhere, so "late food" does not find a
 * hardware stall.
 */
export function searchScore(record: DestinationRecord, query: string, registry: Registry): number {
  const words = normalise(query)
    .split(' ')
    .filter((word) => word.length > 0);
  if (words.length === 0) return 1;
  const name = normalise(record.name);
  const district =
    record.district === null ? '' : normalise(registry.places.get(record.district)?.name ?? '');
  const purposeLabel =
    record.purpose === 'transport' ? 'transport' : PLACE_PURPOSES[record.purpose].label;
  const others = normalise(
    [
      PLACE_CATEGORY_LABEL[record.filter],
      purposeLabel,
      district,
      record.line,
      ...record.activities,
      ...record.keywords,
    ].join(' '),
  );
  let score = 0;
  for (const word of words) {
    if (name.startsWith(word) || name.includes(` ${word}`)) score += 3;
    else if (name.includes(word)) score += 2;
    else if (others.includes(word)) score += 1;
    else return 0;
  }
  return score;
}

/** The destinations a list should show, nearest first. */
export function discover(
  registry: Registry,
  query: DiscoverQuery,
  network: StreetNetwork | null,
  walkKph: number,
): readonly Measured[] {
  const includeUnavailable = query.includeUnavailable ?? true;
  const search = query.search ?? '';
  const scored = registry.records
    .filter((record) => record.kind !== 'city' && record.kind !== 'country')
    .filter(
      (record) =>
        query.filter === undefined || query.filter === null || record.filter === query.filter,
    )
    .filter((record) => includeUnavailable || record.status === 'open')
    .filter(
      (record) => query.city === null || record.city === query.city || record.id === query.city,
    )
    .map((record) => ({ record, score: searchScore(record, search, registry) }))
    .filter((entry) => entry.score > 0);
  const searching = normalise(search).length > 0;
  const measured = scored
    .map((entry) => ({
      ...measure(entry.record, query.from, network, walkKph),
      score: entry.score,
    }))
    .filter((entry) => searching || entry.record.kind !== 'district')
    .sort(
      (a, b) =>
        (searching ? b.score - a.score : 0) ||
        Number(a.record.status !== 'open') - Number(b.record.status !== 'open') ||
        a.metres - b.metres ||
        a.record.name.localeCompare(b.record.name),
    )
    .map(({ record, metres, walkMinutes, basis }) => ({ record, metres, walkMinutes, basis }));
  return query.limit === undefined ? measured : measured.slice(0, query.limit);
}

/** The filters with at least one destination behind them, in the offered order. */
export function filtersPresent(
  registry: Registry,
  order: readonly PlaceCategory[],
): readonly PlaceCategory[] {
  const present = new Set(registry.records.map((record) => record.filter));
  return order.filter((filter) => filter !== 'area' && present.has(filter));
}
