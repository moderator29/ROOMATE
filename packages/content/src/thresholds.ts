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

import { HOME_UNIT, SEED_DISTRICT } from './city/places.js';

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
  /** The picture's own ground, painted until it lands. */
  readonly ground: string;
  /** Somebody is in: their feet go past the gap under the door. */
  readonly someoneIn: boolean;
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

export const THRESHOLDS = {
  /** Number 14, third floor: the front door of 3B, and everybody's shoes. */
  home: {
    opening: { x: 0.4077, y: 0.1715, width: 0.1846, height: 0.6167 },
    leaves: 1,
    ground: '#6f675d',
    someoneIn: true,
  },
  /** The street door of Number 14, from inside, with two of them waiting on the step. */
  street: {
    opening: { x: 0.3712, y: 0.1127, width: 0.2576, height: 0.6755 },
    leaves: 2,
    ground: '#5f5a52',
    someoneIn: false,
  },
} as const satisfies Readonly<Record<string, ThresholdScene>>;

export type ThresholdId = keyof typeof THRESHOLDS;

/** The door a place is entered by, or null while it has no picture of its own. */
export function thresholdOf(place: string): ThresholdId | null {
  if (place === HOME_UNIT) return 'home';
  return place === SEED_DISTRICT ? 'street' : null;
}

export function thresholdPicture(id: ThresholdId, shape: 'tall' | 'wide'): string {
  return `/thresholds/${id}-${shape}.webp`;
}
