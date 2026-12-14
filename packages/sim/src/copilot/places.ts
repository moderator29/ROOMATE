/**
 * Where Nosy reads places from: one interface, swappable.
 *
 * Lane 15 owns the one destination registry the world and the map share
 * (`docs/design/MAP.md`, `sim/navigation/registry.ts`). Nosy reads it through
 * `PlaceSource`, so the test that says "never a place outside the registry"
 * runs against the same records the map draws, and a test can plug in a
 * registry of its own.
 */

import {
  SEED_PLACES,
  VENUES,
  brandForVenue,
  purposeOfPlace,
  type PlacePurposeId,
} from '@roomate/content';
import { buildRegistry, defaultRegistryInput, type Registry } from '../navigation/registry.js';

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
  /** Opening hours in minutes of the day, from the venue; absent: never shuts. */
  readonly hours?: { readonly opens: number; readonly closes: number };
  /** The brand trading here, from the brand bible, when one does. */
  readonly brandId?: string;
  /**
   * Other words a player uses for it ("airport" for Riverside International),
   * from the registry's own keywords. Matched only when a question asks for
   * one place by a name that is not a name.
   */
  readonly keywords?: readonly string[];
}

/** The venue's hours and its brand, for a place. */
function tradeAt(placeId: string): Pick<CopilotPlace, 'hours' | 'brandId'> {
  const venue = VENUES.find((v) => v.place === placeId);
  if (venue === undefined) return {};
  const brand = brandForVenue(venue.id);
  return {
    hours: { opens: venue.hours.opens, closes: venue.hours.closes },
    ...(brand === undefined ? {} : { brandId: brand.id }),
  };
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

/**
 * The registry place an address sits in: itself, or the nearest ancestor the
 * registry lists. A job at "the market block" is shown at Market Row, the
 * nearest place the map can point at, rather than at an address it cannot.
 */
export function placeWithin(source: PlaceSource, id: string): CopilotPlace | undefined {
  let at: string | undefined = id;
  while (at !== undefined) {
    const found = source.byId(at);
    if (found !== undefined) return found;
    at = parentOf(at);
  }
  return undefined;
}

/** A source over any list of places, for the seed world and for tests. */
export function placeSourceOf(places: readonly CopilotPlace[]): PlaceSource {
  const index = new Map(places.map((place) => [place.id, place]));
  return {
    all: () => places,
    byId: (id) => index.get(id),
  };
}

/**
 * A source over Lane 15's registry. Stops are left out: Nosy talks about
 * places, and a stop is reached through the journey planner, not offered as
 * somewhere to go. A record's purpose is the registry's own; where one says
 * `transport` the place is filed by `purposeOfPlace`, the same reading the
 * registry itself falls back on.
 */
export function placeSourceFromRegistry(registry: Registry): PlaceSource {
  return placeSourceOf(
    registry.records
      .filter((record) => record.source === 'place')
      .map((record): CopilotPlace => {
        const parentId = parentOf(record.place);
        return {
          id: record.place,
          name: record.name,
          line: record.line,
          status: record.status,
          purpose:
            record.purpose === 'transport' ? purposeOfPlace({ id: record.place }) : record.purpose,
          ...(parentId === undefined ? {} : { parentId }),
          ...tradeAt(record.place),
          ...(record.keywords.length === 0 ? {} : { keywords: record.keywords }),
        };
      }),
  );
}

/** The registry Nosy reads in the game: the one the map draws. */
export const registryPlaceSource: PlaceSource = placeSourceFromRegistry(
  buildRegistry(defaultRegistryInput()),
);

/**
 * Every place the world draws, registry or not. Only for the client's
 * "where am I" line, which names the room or landing the player stands in;
 * Nosy's answers never read it.
 */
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
      ...tradeAt(place.id),
    };
  }),
);
