/**
 * What a place is _for_, said before a player pays to go there.
 *
 * The founder's complaint about the location selector, which the audit of
 * 10 December calls accurate: the destinations wear near-identical marks,
 * the list reads as a list rather than a city, and nothing tells a player
 * what a place is for until they have spent the fare. Every fact needed to
 * fix that already exists — a place declares its venue, and a venue declares
 * what it trades — so this is a reading of data we hold, not new data.
 *
 * One purpose per place, worked out in three steps, narrowest first:
 *
 * 1. the place's entry in the destination registry (`destinations.ts`),
 *    which is where every destination's purpose is declared;
 * 2. the kind of venue standing on it, for a place with no entry;
 * 3. the kind of place it is, which is the only thing a room or a landing
 *    has to go on.
 *
 * The label and the line are the player's words for it. The mark is an id,
 * never a drawing: `CLAUDE.md` §8 keeps content free of components, and the
 * client maps a mark to one icon from the one icon set.
 */

import { destinationEntryAt } from '../destinations.js';

/** What a player goes there to do. */
export type PlacePurposeId =
  | 'home'
  | 'food'
  | 'goods'
  | 'clothes'
  | 'tools'
  | 'homeware'
  | 'wheels'
  | 'care'
  | 'night'
  | 'green'
  | 'travel'
  | 'area';

/**
 * The map's filters: the eight the founder named (directive §9G, 14
 * December), plus the one that is not a destination at all. A country, a
 * city and a district are places you open, not places you visit, so they
 * are never filed with the shops.
 */
export type PlaceCategory =
  | 'food'
  | 'shopping'
  | 'entertainment'
  | 'recreation'
  | 'transport'
  | 'health'
  | 'housing'
  | 'services'
  | 'area';

export interface PlacePurposeDef {
  readonly id: PlacePurposeId;
  /** Two words at most. It sits on a chip beside the name. */
  readonly label: string;
  /** What you can do there, in the player's words. Twelve words or fewer. */
  readonly doing: string;
  /** Which icon the client draws. Content names it; it never draws it. */
  readonly mark: string;
  readonly category: PlaceCategory;
}

export const PLACE_PURPOSES: Readonly<Record<PlacePurposeId, PlacePurposeDef>> = {
  home: {
    id: 'home',
    label: 'Home',
    doing: 'Sleep, cook, argue, and find the rent.',
    mark: 'home',
    category: 'housing',
  },
  food: {
    id: 'food',
    label: 'Food',
    doing: 'Buy food by the bag and cook it later.',
    mark: 'food',
    category: 'food',
  },
  goods: {
    id: 'goods',
    label: 'Corner shop',
    doing: 'Odds and ends, open late, priced like it.',
    mark: 'goods',
    category: 'shopping',
  },
  clothes: {
    id: 'clothes',
    label: 'Clothes',
    doing: 'Buy what your raccoon wears, and wear it out.',
    mark: 'clothes',
    category: 'shopping',
  },
  tools: {
    id: 'tools',
    label: 'Hardware',
    doing: 'Buckets, nails and whatever is broken this week.',
    mark: 'tools',
    category: 'shopping',
  },
  homeware: {
    id: 'homeware',
    label: 'Homeware',
    doing: 'Furniture for the flat. You carry it home.',
    mark: 'homeware',
    category: 'shopping',
  },
  wheels: {
    id: 'wheels',
    label: 'Vehicles',
    doing: 'Buy something with wheels. Park it at the kerb.',
    mark: 'wheels',
    category: 'shopping',
  },
  care: {
    id: 'care',
    label: 'Care',
    doing: 'Get patched up when a raccoon stops coping.',
    mark: 'care',
    category: 'health',
  },
  night: {
    id: 'night',
    label: 'Night out',
    doing: 'Music, company, and a considerably worse morning.',
    mark: 'night',
    category: 'entertainment',
  },
  green: {
    id: 'green',
    label: 'Green space',
    doing: 'Sit outside where nobody is washing up.',
    mark: 'green',
    category: 'recreation',
  },
  travel: {
    id: 'travel',
    label: 'Travel',
    doing: 'Check in, drop the bag, and fly somewhere else.',
    mark: 'plane',
    category: 'transport',
  },
  area: {
    id: 'area',
    label: 'Area',
    doing: 'A part of the city. Open it to see inside.',
    mark: 'area',
    category: 'area',
  },
};

/** The order the filters are offered in, and what each chip says. */
export const PLACE_CATEGORY_ORDER: readonly PlaceCategory[] = [
  'food',
  'shopping',
  'entertainment',
  'recreation',
  'transport',
  'health',
  'housing',
  'services',
  'area',
];

export const PLACE_CATEGORY_LABEL: Readonly<Record<PlaceCategory, string>> = {
  food: 'Food',
  shopping: 'Shopping',
  entertainment: 'Entertainment',
  recreation: 'Recreation',
  transport: 'Transport',
  health: 'Health',
  housing: 'Housing',
  services: 'Services',
  area: 'Areas',
};

/** What each kind of venue is for. Every `VenueKind` has an answer here. */
const PURPOSE_BY_VENUE: Readonly<Record<string, PlacePurposeId>> = {
  home: 'home',
  market: 'food',
  grocer: 'food',
  shop: 'goods',
  stall: 'goods',
  showroom: 'homeware',
  dealer: 'wheels',
};

/**
 * What a place of this kind is, when nothing narrower says.
 *
 * Anything at or above a block is an area: somewhere you open rather than
 * somewhere you go. Anything inside a building, with no venue trading in
 * it, is somewhere raccoons live — which is what Number 14, its landings
 * and the neighbours' flats all are.
 */
const PURPOSE_BY_KIND: Readonly<Record<string, PlacePurposeId>> = {
  country: 'area',
  city: 'area',
  district: 'area',
  block: 'area',
  building: 'home',
  floor: 'home',
  unit: 'home',
  room: 'home',
};

export interface PlaceFacts {
  readonly id: string;
  /** The place's kind in the world graph: `building`, `district`, and so on. */
  readonly kind?: string | undefined;
  /** The kind of venue trading there, when one does. */
  readonly venueKind?: string | undefined;
}

/** What this place is for. Never guesses: it falls back to `area`. */
export function purposeOfPlace(place: PlaceFacts): PlacePurposeId {
  const byEntry = destinationEntryAt(place.id)?.purpose;
  if (byEntry !== undefined) return byEntry;
  const byVenue = place.venueKind === undefined ? undefined : PURPOSE_BY_VENUE[place.venueKind];
  if (byVenue !== undefined) return byVenue;
  const byKind = place.kind === undefined ? undefined : PURPOSE_BY_KIND[place.kind];
  return byKind ?? 'area';
}

/** The whole definition, for a place. */
export function purposeFor(place: PlaceFacts): PlacePurposeDef {
  return PLACE_PURPOSES[purposeOfPlace(place)];
}
