/**
 * A string as a place id.
 *
 * The map itself reads the destination registry (`./registry.ts`); travel
 * and the Go sheet still walk the world graph by id, and this is the one
 * door a plain string comes through on its way in.
 */

import { placeId } from '@roomate/world';

/** A string as a place id, or null when it is not one. */
export function asPlaceId(value: string): ReturnType<typeof placeId> | null {
  try {
    return placeId(...value.split('/'));
  } catch {
    return null;
  }
}
