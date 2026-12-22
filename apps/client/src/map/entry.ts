/**
 * Which districts a player can really go into today, worked out from the
 * place tree and never written down.
 *
 * - `street`: a journey puts you on its own ground, out of doors.
 * - `rooms`: there is no street to walk, but there are open doors in it that a
 *   journey ends behind.
 * - `shut`: nothing in it can be reached.
 */

import {
  CLOSED_DISTRICTS,
  CLOSED_STATE_WORD,
  INTERIORS,
  SEED_CITY,
  type ClosedDistrict,
} from '@roomate/content';
import { REGISTRY } from './registry.ts';
import { reachable, targetFor } from './travelWorld.ts';

export type DistrictEntry = 'street' | 'rooms' | 'shut';

/** Whether any door in a district can be gone through, by its whole address. */
export const districtOpen = (place: string): boolean =>
  REGISTRY.records.some(
    (record) =>
      record.source === 'place' &&
      record.kind !== 'district' &&
      record.district === place &&
      record.stage === 'open',
  );

/** What a shut district says for itself, or null for one with a door that opens. */
export function closedWords(place: string): (ClosedDistrict & { readonly word: string }) | null {
  const words = CLOSED_DISTRICTS[place.slice(SEED_CITY.length + 1)];
  return words === undefined || districtOpen(place)
    ? null
    : { ...words, word: CLOSED_STATE_WORD[words.state] };
}

export function districtEntry(id: string): DistrictEntry {
  const place = `${SEED_CITY}/${id}`;
  const target = targetFor(place);
  if (reachable(place) && target?.place === place && !(place in INTERIORS)) return 'street';
  const rooms = REGISTRY.records.some(
    (record) =>
      record.source === 'place' &&
      record.district === place &&
      record.id !== place &&
      record.stage === 'open' &&
      reachable(record.place),
  );
  return rooms ? 'rooms' : 'shut';
}
