/**
 * Which districts a player can really go into today, worked out from the
 * place tree and never written down.
 *
 * - `street`: a journey puts you on its own ground, out of doors.
 * - `rooms`: there is no street to walk, but there are open doors in it that a
 *   journey ends behind.
 * - `shut`: nothing in it can be reached.
 */

import { INTERIORS, SEED_CITY } from '@roomate/content';
import { REGISTRY } from './registry.ts';
import { reachable, targetFor } from './travelWorld.ts';

export type DistrictEntry = 'street' | 'rooms' | 'shut';

/** Whether a trip to a place puts you down out of doors, on the ground of the place itself. */
export const isGround = (place: string): boolean =>
  reachable(place) && targetFor(place)?.place === place && !(place in INTERIORS);

export function districtEntry(id: string): DistrictEntry {
  const place = `${SEED_CITY}/${id}`;
  if (isGround(place)) return 'street';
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
