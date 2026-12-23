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
import { SEED_DISTRICT } from './city/places.js';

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
  /** Glass doors slide into the wall; the rest swing. */
  readonly opens: 'swing' | 'slide';
  /** The picture's own ground, painted until it lands. */
  readonly ground: string;
  /** Somebody is in: their feet go past the gap under the door. */
  readonly someoneIn: boolean;
  /** What else may be found on the floor there, another day. */
  readonly visitors: readonly string[];
}

/** Every picture is this shape, and the upright file is this much of its width, from the middle. */
export const THRESHOLD_PICTURE = { ratio: 5 / 3, tallShare: 0.45, tallBelow: 0.75 } as const;

/**
 * The patch of floor before every door where the joke changes from day to
 * day, as shares of the picture: `SPOT` in `tools/render/thresholds/set.py`.
 */
export const THRESHOLD_VISITOR = { x: 0.34, y: 0.79, width: 0.32, height: 0.19 } as const;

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
  someoneIn: false,
} as const;

export const THRESHOLDS = {
  /** Number 14, third floor: the front door of 3B, and everybody's shoes. */
  home: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    opens: 'swing',
    ground: '#6f675d',
    someoneIn: true,
    visitors: ['cat', 'pizza'],
  },
  /** A front door that could be anybody's: a bare mat, and the spare key where nobody would look. */
  front: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    opens: 'swing',
    ground: '#6f6a62',
    someoneIn: true,
    visitors: [],
  },
  /** A hotel room's door, and what is left of last night's supper. */
  hotel: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    opens: 'swing',
    ground: '#6e5a52',
    someoneIn: false,
    visitors: [],
  },
  /** The street door of Number 14, from inside, with two of them waiting on the step. */
  street: { ...DOUBLE, opens: 'swing', ground: '#5f5a52', visitors: ['duck'] },
  /** The mall's glass doors, and the doughnut its top floor lost. */
  galleria: { ...DOUBLE, opens: 'slide', ground: '#8a6a4c', visitors: ['bitten'] },
  /** The glass hall, a train in, and a chewed ticket. */
  station: { ...DOUBLE, opens: 'slide', ground: '#9a9a98', visitors: ['return'] },
  /** The terminal, and a suitcase nobody owns. */
  airport: { ...DOUBLE, opens: 'slide', ground: '#b4b6b8', visitors: ['still'] },
  /** An iron gate into Tower Quay, and somebody important's lunch. */
  quay: { ...DOUBLE, opens: 'swing', ground: '#8a5444', visitors: ['duck'] },
  /** A beach hut's doors, shut for the winter: gulls only. */
  coast: { ...DOUBLE, opens: 'swing', ground: '#e6d3b4', visitors: ['castle'] },
  /** Any other way in: red doors, and a wet floor that told everybody. */
  hall: { ...DOUBLE, opens: 'swing', ground: '#8c7f70', visitors: [] },
} as const satisfies Readonly<Record<string, ThresholdScene>>;

export type ThresholdId = keyof typeof THRESHOLDS;

/**
 * Which door each place is entered by, by the last part of its address. A
 * place that is not here is waited for at a front door if somebody lives there,
 * at a room's door in the hotel, and otherwise in the hall.
 */
export const THRESHOLD_OF_PLACE: Readonly<Record<string, ThresholdId>> = {
  'flat-3b': 'home',
  galleria: 'galleria',
  'riverside-central': 'station',
  'riverside-international': 'airport',
  'tower-quay': 'quay',
  'meridian-square': 'quay',
  'quay-walk': 'quay',
  saltmere: 'coast',
};

/** The hotel, by the part of an address its floors and rooms share; its lobby and roof are not behind a room's door. */
const HOTEL = 'the-overnight';
const HOTEL_OPEN: readonly string[] = ['f0', 'roof'];

/** Number 14, by the part of an address every floor and flat of it shares. */
const OWN_HOUSE = 'number-14';

/**
 * The door a place is entered by, coming from `from`: null when he was
 * nowhere yet. The street's picture is Number 14's own street door from
 * inside, his number over it and his flatmates in the glass, so it is only
 * there when he comes out of Number 14.
 */
export function thresholdOf(place: string, from: string | null = null): ThresholdId {
  if (place === SEED_DISTRICT) {
    return from?.split('/').includes(OWN_HOUSE) === true ? 'street' : 'hall';
  }
  const parts = place.split('/');
  const last = parts.at(-1) ?? '';
  const own = THRESHOLD_OF_PLACE[last];
  if (own !== undefined) return own;
  if (isHomePlace(place)) return 'front';
  return parts.includes(HOTEL) && !HOTEL_OPEN.includes(last) ? 'hotel' : 'hall';
}

/** What takes him somewhere, or is drawn instead of a place, has a door too. */
export const THRESHOLD_OF_RIDE = {
  train: 'station',
  cabin: 'airport',
  coast: 'coast',
} as const satisfies Readonly<Record<string, ThresholdId>>;

export type ThresholdRide = keyof typeof THRESHOLD_OF_RIDE;

/** What is on the floor on a given day: usually the picture's own joke, some days a visitor. */
export function visitorOn(id: ThresholdId, day: number): string | null {
  const { visitors }: ThresholdScene = THRESHOLDS[id];
  const turn = (day + Object.keys(THRESHOLDS).indexOf(id)) % (visitors.length + 1);
  return visitors[turn - 1] ?? null;
}

export function thresholdPicture(id: ThresholdId, shape: 'tall' | 'wide'): string {
  return `/thresholds/${id}-${shape}.webp`;
}

export function visitorPicture(id: ThresholdId, visitor: string): string {
  return `/thresholds/${id}-visitor-${visitor}.webp`;
}
