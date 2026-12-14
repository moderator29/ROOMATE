/**
 * Every way the registry can disagree with the world, as a list of sentences.
 *
 * The tests assert this list is empty for the content that ships, and that
 * each rule fires when its mismatch is planted. A new place, venue or stop
 * that forgets the registry fails the build here, not on a player's map.
 */

import { PLACE_CATEGORY_ORDER, PLACE_PURPOSES } from '@roomate/content';
import { kindOfId } from './places.js';
import { buildRegistry, type RegistryInput } from './registry.js';

/**
 * The categories a record may be filed under: the founder's eight filters,
 * and `area` for a city or a district. The map and the copilot (Lane 24)
 * file places by this one field, so no record may be without one.
 */
const FILED = new Set<string>(PLACE_CATEGORY_ORDER);

/** Kinds that are always destinations: you can open a city or a district. */
const AREA_KINDS = new Set(['city', 'district']);

export function registryProblems(input: RegistryInput): readonly string[] {
  const problems: string[] = [];
  const places = new Map(input.places.map((place) => [place.id, place]));
  const entered = new Map<string, number>();

  for (const entry of input.entries) {
    entered.set(entry.place, (entered.get(entry.place) ?? 0) + 1);
    if (!places.has(entry.place)) {
      problems.push(`Destination ${entry.place} has no place behind it.`);
      continue;
    }
    if (!Object.hasOwn(PLACE_PURPOSES, entry.purpose)) {
      problems.push(`Destination ${entry.place} is filed under no category.`);
    }
    const trades = input.venueHours.has(entry.place);
    if (entry.hours === 'venue' && !trades) {
      problems.push(`Destination ${entry.place} reads venue hours, but no venue trades there.`);
    }
    if (entry.hours === 'always' && trades) {
      problems.push(`Destination ${entry.place} says it never shuts, but its venue keeps hours.`);
    }
  }
  for (const [place, count] of entered) {
    if (count > 1) problems.push(`Destination ${place} is entered ${count} times.`);
  }

  for (const place of input.places) {
    const kind = kindOfId(place.id);
    const mustEnter = place.venue !== undefined || (kind !== null && AREA_KINDS.has(kind));
    if (mustEnter && !entered.has(place.id)) {
      problems.push(`Place ${place.id} is a destination but the registry does not list it.`);
    }
  }

  for (const place of input.venueHours.keys()) {
    if (!places.has(place)) problems.push(`A venue trades at ${place}, which is not a place.`);
  }

  const stopIds = new Set<string>();
  for (const stop of input.stops) {
    if (stopIds.has(stop.id)) problems.push(`Stop ${stop.id} is declared twice.`);
    stopIds.add(stop.id);
    if (!places.has(stop.place))
      problems.push(`Stop ${stop.id} serves ${stop.place}, which is not a place.`);
  }

  const registry = buildRegistry(input);
  for (const record of registry.records) {
    const isArea = record.kind === 'city' || record.kind === 'district';
    if (!FILED.has(record.filter)) {
      problems.push(`Destination ${record.id} is filed under no category.`);
    } else if ((record.filter === 'area') !== isArea) {
      problems.push(
        `Destination ${record.id} is filed as ${record.filter}, which does not fit a ${record.kind}.`,
      );
    }
    if (record.source !== 'place' || record.status !== 'open') continue;
    if (record.kind === 'city' || record.kind === 'country') continue;
    if (record.reachedBy.length === 0) {
      problems.push(`Destination ${record.id} is open, but nothing on the map reaches it.`);
    }
    const district = record.district;
    const districtHasDoors =
      district !== null && [...input.doors.keys()].some((id) => id.startsWith(`${district}/`));
    if (districtHasDoors && record.kind !== 'district' && record.door === null) {
      problems.push(`Destination ${record.id} has no door in the world to arrive at.`);
    }
  }

  return problems;
}
