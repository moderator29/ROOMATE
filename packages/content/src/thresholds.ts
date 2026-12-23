/**
 * The doors a wait stands behind (`docs/design/ARRIVALS.md`).
 *
 * A place is never waited for behind a blank card. The player stands at its
 * real threshold, lit and still, the line along the sill fills with what has
 * truly arrived, and the leaves open onto the place itself, already drawn.
 *
 * Each picture is taken straight on, so an opening is a true rectangle and
 * its leaves can swing. Two files each: the whole width, and the middle of it
 * for a phone held upright.
 */

import { isHomePlace } from './building/homes.js';
import { GLASSWHARF, SEED_DISTRICT, THE_GREEN } from './city/places.js';
import { SQUARE_PLACE } from './city/square.js';
import { ENTRANCES, entranceAt, type EntranceId } from './entrances/index.js';
import { LARKHILL_CLOSE } from './homes/places.js';

export interface ThresholdScene {
  /** What the leaves fill: shares of the whole picture, from its top left. */
  readonly opening: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  /** One leaf swings from its left edge; two part in the middle. */
  readonly leaves: 1 | 2;
  /** Glass doors slide into the wall, a shutter goes up over the doorway, the rest swing. */
  readonly opens: 'swing' | 'slide' | 'up';
  /** The picture's own ground, painted until it lands. */
  readonly ground: string;
  /** Somebody is in: their feet go past the gap under the door. */
  readonly someoneIn?: boolean;
}

/** Every picture is this shape, and the upright file is this much of its width, from the middle. */
export const THRESHOLD_PICTURE = { ratio: 5 / 3, tallShare: 0.45, tallBelow: 0.75 } as const;

/**
 * How long a door stays shut before it says something, in milliseconds. It
 * never opens because time ran out: only a drawn place opens it. Slow counts
 * from when the wait began. Stuck counts from the last thing that arrived,
 * and comes sooner when a file is known to have failed.
 */
export const THRESHOLD_WAIT = { slowMs: 15_000, stuckMs: 90_000, failedMs: 15_000 } as const;

/** Every double door stands in the same opening. */
const DOUBLE = {
  opening: { x: 0.3712, y: 0.1127, width: 0.2576, height: 0.6755 },
  leaves: 2,
} as const;

const DOORS = {
  /** Number 14, third floor: the front door of 3B, and everybody's shoes. */
  home: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    opens: 'swing',
    ground: '#6f675d',
    someoneIn: true,
  },
  /** A front door that could be anybody's: a bare mat, and the spare key where nobody would look. */
  front: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    opens: 'swing',
    ground: '#6f6a62',
    someoneIn: true,
  },
  /** A hotel room's door, and what is left of last night's supper. */
  hotel: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    opens: 'swing',
    ground: '#6e5a52',
  },
  /** The street door of Number 14, from inside, with two of them waiting on the step. */
  street: { ...DOUBLE, opens: 'swing', ground: '#5f5a52' },
  /** The mall's glass doors, and the doughnut its top floor lost. */
  galleria: { ...DOUBLE, opens: 'slide', ground: '#8a6a4c' },
  /** An iron gate into Tower Quay, and somebody important's lunch. */
  quay: { ...DOUBLE, opens: 'swing', ground: '#8a5444' },
  /** A beach hut's doors, shut for the winter: gulls only. */
  coast: { ...DOUBLE, opens: 'swing', ground: '#e6d3b4' },
} as const satisfies Readonly<Record<string, ThresholdScene>>;

export type ThresholdId = keyof typeof DOORS | EntranceId;

/** Every door there is a picture of: the first ones, and each place's own way in. */
export const THRESHOLDS: Readonly<Record<ThresholdId, ThresholdScene>> = { ...DOORS, ...ENTRANCES };

/** The places whose door was drawn before `entrances/`, by the last part of their address. */
const FIRST_DOORS: Readonly<Record<string, ThresholdId>> = {
  'flat-3b': 'home',
  galleria: 'galleria',
  'riverside-central': 'station',
  'tower-quay': 'quay',
  'meridian-square': 'quay',
  'quay-walk': 'quay',
  saltmere: 'coast',
};

/** Open ground: a square, a green, a close. He comes out into it. */
const OUTDOORS: ReadonlySet<string> = new Set([
  SQUARE_PLACE,
  GLASSWHARF,
  THE_GREEN,
  LARKHILL_CLOSE,
]);

/** Houses whose floors and halls are somebody's landing, and the hotel, by the part of an address they share. */
const HOUSES: readonly string[] = ['number-14', 'tern-house'];
const HOTEL = 'the-overnight';

/** Number 14, by the part of an address every floor and flat of it shares. */
const OWN_HOUSE = 'number-14';

/**
 * What a place stands behind until its own way in is drawn: a picture of the
 * same family with nobody's name on it, never 3B's door and never another
 * place's sign.
 */
function borrowed(place: string): ThresholdId {
  const parts = place.split('/');
  if (OUTDOORS.has(place)) return 'outdoors';
  if (parts.includes(HOTEL)) return 'hotel';
  return isHomePlace(place) || parts.some((part) => HOUSES.includes(part)) ? 'front' : 'shopfront';
}

/**
 * The door a place is entered by, coming from `from`: null when he was
 * nowhere yet. Coming out of Number 14 the street is seen through that
 * house's own street door, his number over it.
 *
 * `sought` is what he picked in Go or on the map. A shop with no inside puts
 * him down on the street before it, and he still sees the front he chose.
 */
export function thresholdOf(
  place: string,
  from: string | null = null,
  sought: string | null = null,
): ThresholdId {
  const chosen = place === SEED_DISTRICT && sought !== null ? entranceAt(sought) : undefined;
  if (chosen !== undefined) return chosen;
  if (place === SEED_DISTRICT && from?.split('/').includes(OWN_HOUSE) === true) return 'street';
  return entranceAt(place) ?? FIRST_DOORS[place.split('/').at(-1) ?? ''] ?? borrowed(place);
}

/** What takes him somewhere, or is drawn instead of a place, has a door too. */
export const THRESHOLD_OF_RIDE = {
  train: 'station',
  cabin: 'airport',
  coast: 'coast',
} as const satisfies Readonly<Record<string, ThresholdId>>;

export type ThresholdRide = keyof typeof THRESHOLD_OF_RIDE;

export function thresholdPicture(id: ThresholdId, shape: 'tall' | 'wide'): string {
  return `/thresholds/${id}-${shape}.webp`;
}
