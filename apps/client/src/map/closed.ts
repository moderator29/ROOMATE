/**
 * Which districts are shut, from the place tree and the one table of words.
 *
 * A district in the table whose own status is not open is shut: mist lies on
 * it and it offers no street. A home that was built before its district may
 * still be visited (Studio 12A on Tower Quay); it is a room, and says so in
 * the place tree itself.
 */

import {
  CLOSED_DISTRICTS,
  CLOSED_STATE_WORD,
  SEED_CITY,
  type ClosedDistrict,
} from '@roomate/content';
import { REGISTRY } from './registry.ts';

/** What a shut district says for itself, or null for any other place. */
export function closedWords(place: string): (ClosedDistrict & { readonly word: string }) | null {
  const words = CLOSED_DISTRICTS[place.slice(SEED_CITY.length + 1)];
  const status = REGISTRY.places.get(place)?.status;
  return words === undefined || status === 'open'
    ? null
    : { ...words, word: CLOSED_STATE_WORD[words.state] };
}

/** Whether any door in a district can be gone through, by its whole address. */
export const districtOpen = (place: string): boolean =>
  REGISTRY.records.some(
    (record) =>
      record.source === 'place' &&
      record.kind !== 'district' &&
      record.district === place &&
      record.stage === 'open',
  );
