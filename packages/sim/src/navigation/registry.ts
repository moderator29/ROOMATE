/**
 * The destination registry, joined: one record per place a player can look
 * up, built from the seed places and the registry entries, never copied.
 *
 * Content holds two kinds of fact. `SEED_PLACES` says what a place is called,
 * where it stands and whether it is open; `DESTINATIONS` says what the map
 * needs on top (purpose, prominence, hours source, activities). This join adds
 * what follows from those: the district and city it is in, its centre and its
 * door in city metres, its opening hours from the venue trading there, the
 * filter and mark it shows under, and the transport that reaches it.
 *
 * Transport stops are destinations too (directive §9A, "transport stations"),
 * each tied to the place it serves. The Loop's kerbs come in today; Lane 14's
 * Tailway stops arrive through the same `NavStop` shape (`docs/design/MAP.md`).
 *
 * Nothing here reads a clock or a random number: the same input gives the
 * same registry on every device.
 */

import {
  DESTINATIONS,
  PLACE_PURPOSES,
  SEED_PLACES,
  TRANSIT_ROUTES,
  TRAVEL_MODES,
  VENUES,
  type DestinationEntry,
  type DestinationProminence,
  type DestinationStage,
  type PlaceCategory,
  type PlacePurposeId,
  type TailwayMode,
} from '@roomate/content';
import { tailwayNavStops } from '../transit/network/navStops.js';
import type { NavHours } from './hours.js';
import {
  ancestorOfKind,
  chainOf,
  cityPointOf,
  kindOfId,
  placeBook,
  type CityPoint,
  type NavPlace,
  type NavPlaceKind,
  type PlaceBook,
} from './places.js';

/** A way a destination can be reached. The Tailway's modes come from Lane 14; flight joins later. */
export type ReachMode = 'walk' | 'taxi' | 'loop' | TailwayMode;

/** A transport stop: a kerb, a station or a pier, at a point, serving a place. */
export interface NavStop {
  readonly id: string;
  readonly name: string;
  /** The place a rider is at when they step off here. Must exist. */
  readonly place: string;
  /** In city metres. */
  readonly at: CityPoint;
  /** Which service stops here, by route or line id. */
  readonly lines: readonly string[];
  readonly mode: Exclude<ReachMode, 'walk' | 'taxi'>;
  /** Its own line for the map; otherwise "Stop for <place>." */
  readonly line?: string;
  /** Drawn dimmed and never offered, whatever the place it serves. */
  readonly listed?: boolean;
}

/** A door, in the metres of the district it stands in. */
export interface NavDoor {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

export interface RegistryInput {
  readonly places: readonly NavPlace[];
  readonly entries: readonly DestinationEntry[];
  /** Opening hours by the place a venue trades at. */
  readonly venueHours: ReadonlyMap<string, NavHours>;
  readonly stops: readonly NavStop[];
  /** Whether a taxi can be called inside a district (the cab's `available`). */
  readonly taxiInDistricts: boolean;
  /**
   * Doors laid by the district generator, keyed by place id, in district
   * metres. A destination without one of its own uses its nearest
   * ancestor's: Flat 3B's street door is Number 14's.
   */
  readonly doors: ReadonlyMap<string, NavDoor>;
}

export interface DestinationRecord {
  /** The place id, or `stop:<id>` for a transport stop. */
  readonly id: string;
  readonly source: 'place' | 'stop';
  /** The place behind the record: itself, or the place a stop serves. */
  readonly place: string;
  readonly name: string;
  readonly line: string;
  readonly kind: NavPlaceKind | 'stop';
  readonly purpose: PlacePurposeId | 'transport';
  readonly filter: PlaceCategory;
  readonly mark: string;
  readonly prominence: DestinationProminence;
  readonly district: string | null;
  readonly city: string | null;
  /** The centre, in city metres. */
  readonly point: CityPoint;
  /** The street door, in city metres, when the world has laid one. */
  readonly door: (CityPoint & { readonly facing: number }) | null;
  readonly status: 'open' | 'closed' | 'listed';
  /** Open, built, planned or locked: what the map shows (`DestinationStage`). */
  readonly stage: DestinationStage;
  /** Null: never shuts. */
  readonly hours: NavHours | null;
  readonly activities: readonly string[];
  readonly keywords: readonly string[];
  readonly reachedBy: readonly ReachMode[];
  /** Stops serving it (for a stop record, the stop itself). */
  readonly stops: readonly string[];
}

export interface Registry {
  readonly records: readonly DestinationRecord[];
  readonly byId: ReadonlyMap<string, DestinationRecord>;
  readonly places: PlaceBook;
}

export const STOP_PREFIX = 'stop:';

/** What a player might type to find a stop of each kind. */
const STOP_WORDS: Readonly<Record<NavStop['mode'], readonly string[]>> = {
  loop: ['bus'],
  bus: ['bus'],
  metro: ['train', 'station', 'metro'],
  glide: ['train', 'station', 'airport'],
  intercity: ['train', 'station'],
  ferry: ['ferry', 'pier', 'boat'],
};

/** The Loop's kerbs as navigation stops. Market Row's metres are city metres. */
export function loopStops(book: PlaceBook): readonly NavStop[] {
  return TRANSIT_ROUTES.flatMap((route) =>
    route.stops.map((stop): NavStop => {
      const district = ancestorOfKind(stop.placeId, 'district');
      const origin = district === null ? { x: 0, z: 0 } : cityPointOf(book, district);
      return {
        id: stop.id,
        name: stop.name,
        place: stop.placeId,
        at: { x: origin.x + stop.x, z: origin.z + stop.z },
        lines: [route.id],
        mode: 'loop',
      };
    }),
  );
}

/** The registry's input from the content that ships, with doors to be added. */
export function defaultRegistryInput(
  doors: ReadonlyMap<string, NavDoor> = new Map(),
): RegistryInput {
  const book = placeBook(SEED_PLACES);
  return {
    places: SEED_PLACES,
    entries: DESTINATIONS,
    venueHours: new Map(VENUES.map((venue) => [venue.place, venue.hours])),
    stops: [...loopStops(book), ...tailwayNavStops()],
    taxiInDistricts: TRAVEL_MODES.some(
      (mode) => mode.kind === 'cab' && mode.available === 'district',
    ),
    doors,
  };
}

/** Whether a stop serves a place: it stops at it, or at a building it is inside. */
export function stopServes(stop: NavStop, place: string): boolean {
  return place === stop.place || place.startsWith(`${stop.place}/`);
}

function doorFor(
  input: RegistryInput,
  book: PlaceBook,
  place: string,
): (CityPoint & { readonly facing: number }) | null {
  const chain = chainOf(place).slice().reverse();
  for (const step of chain) {
    const door = input.doors.get(step);
    if (door === undefined) continue;
    const district = ancestorOfKind(step, 'district');
    const origin = district === null ? { x: 0, z: 0 } : cityPointOf(book, district);
    return { x: origin.x + door.x, z: origin.z + door.z, facing: door.facing };
  }
  return null;
}

/**
 * Whether a place and every place above it is open. A shut building shuts
 * its flats. A listed district lists everything in it, except a place that
 * says it is open itself: a showcase home is built and playable before the
 * district round it is (Lane 26's Studio 12A, Glasshouse and Number 4).
 */
function effectiveStatus(book: PlaceBook, place: string): 'open' | 'closed' | 'listed' {
  let status: 'open' | 'closed' | 'listed' = 'open';
  const ownOpen = book.get(place)?.status === 'open';
  for (const step of chainOf(place)) {
    const found = book.get(step);
    if (found === undefined) continue;
    if (found.status === 'listed' && !ownOpen) return 'listed';
    if (found.status === 'closed') status = 'closed';
  }
  return status;
}

function reachOf(
  input: RegistryInput,
  place: string,
  status: 'open' | 'closed' | 'listed',
  stops: readonly NavStop[],
): readonly ReachMode[] {
  if (status === 'listed') return [];
  const kind = kindOfId(place);
  if (kind === 'country' || kind === 'city') return [];
  const modes: ReachMode[] = ['walk'];
  if (input.taxiInDistricts && ancestorOfKind(place, 'district') !== null) modes.push('taxi');
  for (const stop of stops) if (!modes.includes(stop.mode)) modes.push(stop.mode);
  return modes;
}

/** The stage a record is in, from its place's status and whether anything reaches it. */
function stageOf(
  status: 'open' | 'closed' | 'listed',
  reachedBy: readonly ReachMode[],
  override: 'locked' | undefined,
): DestinationStage {
  if (status === 'listed') return 'planned';
  if (status === 'closed' || override === 'locked') return 'locked';
  return reachedBy.length > 0 ? 'open' : 'built';
}

function placeRecord(
  input: RegistryInput,
  book: PlaceBook,
  entry: DestinationEntry,
  place: NavPlace,
): DestinationRecord {
  const purpose = PLACE_PURPOSES[entry.purpose];
  const status = effectiveStatus(book, place.id);
  const stops = input.stops.filter((stop) => stop.listed !== true && stopServes(stop, place.id));
  const kind = kindOfId(place.id) ?? 'room';
  const reachedBy = reachOf(input, place.id, status, stops);
  return {
    id: place.id,
    source: 'place',
    place: place.id,
    name: place.name,
    line: place.line,
    kind,
    purpose: entry.purpose,
    filter: purpose.category,
    mark: entry.mark ?? purpose.mark,
    prominence: entry.prominence,
    district: ancestorOfKind(place.id, 'district'),
    city: ancestorOfKind(place.id, 'city'),
    point: cityPointOf(book, place.id),
    door: doorFor(input, book, place.id),
    status,
    hours: entry.hours === 'venue' ? (input.venueHours.get(place.id) ?? null) : null,
    activities: entry.activities,
    keywords: entry.keywords,
    reachedBy,
    stage: stageOf(status, reachedBy, entry.stage),
    stops: stops.map((stop) => stop.id),
  };
}

function stopRecord(input: RegistryInput, book: PlaceBook, stop: NavStop): DestinationRecord {
  const served = book.get(stop.place);
  const status = stop.listed === true ? 'listed' : effectiveStatus(book, stop.place);
  const stopReach: readonly ReachMode[] =
    status === 'listed'
      ? []
      : input.taxiInDistricts
        ? ['walk', 'taxi', stop.mode]
        : ['walk', stop.mode];
  return {
    id: `${STOP_PREFIX}${stop.id}`,
    source: 'stop',
    place: stop.place,
    name: stop.name,
    line: stop.line ?? (served === undefined ? stop.name : `Stop for ${served.name}.`),
    kind: 'stop',
    purpose: 'transport',
    filter: 'transport',
    mark: stop.mode,
    prominence: 'local',
    district: ancestorOfKind(stop.place, 'district'),
    city: ancestorOfKind(stop.place, 'city'),
    point: stop.at,
    door: { ...stop.at, facing: 0 },
    status,
    hours: null,
    activities: [],
    keywords: ['stop', 'transport', ...STOP_WORDS[stop.mode], ...stop.lines],
    reachedBy: stopReach,
    stage: stageOf(status, stopReach, undefined),
    stops: [stop.id],
  };
}

/** The join. Entries that cannot be joined are left out and reported by `registryProblems`. */
export function buildRegistry(input: RegistryInput): Registry {
  const book = placeBook(input.places);
  const records: DestinationRecord[] = [];
  for (const entry of input.entries) {
    const place = book.get(entry.place);
    // An entry with no place, or filed under a purpose that does not exist,
    // is left out here and reported by `registryProblems`.
    if (place !== undefined && Object.hasOwn(PLACE_PURPOSES, entry.purpose)) {
      records.push(placeRecord(input, book, entry, place));
    }
  }
  for (const stop of input.stops) {
    if (book.has(stop.place)) records.push(stopRecord(input, book, stop));
  }
  return { records, byId: new Map(records.map((record) => [record.id, record])), places: book };
}
