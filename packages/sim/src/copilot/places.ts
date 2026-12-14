/**
 * Where Nosy reads places from: one interface, swappable.
 *
 * Lane 15 owns the one destination registry the world and the map share
 * (`content/destinations.ts`, building on cloud A). Until it merges, the
 * places the world actually draws are `SEED_PLACES`. Nosy reads either
 * through `PlaceSource`, so the switch is one line where the source is
 * built, and the test that says "never a place outside the registry" runs
 * against whichever source is plugged in.
 */

import { SEED_PLACES, purposeOfPlace, type PlacePurposeId } from '@roomate/content';

export type PlaceOpenness = 'open' | 'closed' | 'listed';

/** The fields Nosy reads from a place. Anything else stays in the registry. */
export interface CopilotPlace {
  readonly id: string;
  readonly name: string;
  /** The place's own one-liner, quoted as it is. */
  readonly line: string;
  readonly status: PlaceOpenness;
  readonly purpose: PlacePurposeId;
  /** The id of the place this one sits in, when it has one. */
  readonly parentId?: string;
}

export interface PlaceSource {
  readonly all: () => readonly CopilotPlace[];
  readonly byId: (id: string) => CopilotPlace | undefined;
}

/** Ids are paths, `mainland/riverside/market-row/...`; the parent is the path less one. */
function parentOf(id: string): string | undefined {
  const cut = id.lastIndexOf('/');
  return cut > 0 ? id.slice(0, cut) : undefined;
}

/** A source over any list of places, for the seed world and for tests. */
export function placeSourceOf(places: readonly CopilotPlace[]): PlaceSource {
  const index = new Map(places.map((place) => [place.id, place]));
  return {
    all: () => places,
    byId: (id) => index.get(id),
  };
}

/** Today's registry: the places the world draws. */
export const seedPlaceSource: PlaceSource = placeSourceOf(
  SEED_PLACES.map((place): CopilotPlace => {
    const parentId = parentOf(place.id);
    return {
      id: place.id,
      name: place.name,
      line: place.line,
      status: place.status,
      purpose: purposeOfPlace({ id: place.id, venueKind: place.venue?.kind }),
      ...(parentId === undefined ? {} : { parentId }),
    };
  }),
);
