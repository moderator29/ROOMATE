/**
 * The words a journey is told in, and how long each stretch of it lasts.
 *
 * `packages/sim/src/travel/story.ts` cuts a journey into beats and decides
 * which one is on screen. It never knows what any of them are called: the
 * names and the shares live here, with the rest of the tuning, so a writer
 * can change what the raccoon walks past without touching the simulation.
 *
 * **Twelve words or fewer, and no destination promised twice.** The chip is
 * one line on a 390 px-tall screen, and the last beat is the arrival, so it
 * names the place the player chose. The ones before it name what is between
 * here and there — a lane, a crossing, a set of stairs — because that is the
 * part a bar was hiding.
 *
 * A route with no entry here falls back to `GENERIC_LEGS`, which is written
 * to be true of any journey in the city rather than vague about a specific
 * one. Nothing is ever left without a story: a missing route would put the
 * progress bar back, which is the thing we are removing.
 */

import type { AmbientScene } from '../audio.js';
import {
  CORNER_SHOP,
  GROCER,
  HOME_UNIT,
  HOSPITAL,
  MARKET_BUILDING,
  SOCIAL_VENUE,
} from '../city/places.js';

export interface BeatCopy {
  readonly id: string;
  /** The chip's line. Twelve words or fewer. */
  readonly line: string;
  /** This leg's share of the journey, relative to the others. */
  readonly share: number;
  /**
   * Where this stretch happens, so the background can follow the raccoon.
   *
   * `docs/design/STORY-SOUND.md` layer 1: the area bed crossfades beat by
   * beat rather than once per journey, which is what makes a trip sound
   * travelled instead of skipped — you hear the row end and the square
   * open up. It is also what the founder meant by the existing area sounds
   * being "used in some parts" rather than replaced.
   */
  readonly scene: AmbientScene;
}

/**
 * How short a told journey is allowed to get once a player knows the way.
 *
 * Two: the leaving and the arriving. Below that a trip stops being a trip.
 */
export const SHORTEST_STORY_LEGS = 2;

/** Used when a route has no written beats of its own. */
export const GENERIC_LEGS: readonly BeatCopy[] = [
  { id: 'generic/out', line: 'Out the door.', share: 1, scene: 'flat' },
  { id: 'generic/across', line: 'Across the row.', share: 3, scene: 'street' },
  { id: 'generic/there', line: 'Nearly there.', share: 2, scene: 'street' },
];

/**
 * Beats by route, keyed `from→to`.
 *
 * Written one way round on purpose: coming home is a different walk from
 * going out, and the beats say so. `legsFor` does not reverse a route for
 * you, because a reversed list would arrive at the place you left.
 */
export const ROUTE_LEGS: Readonly<Record<string, readonly BeatCopy[]>> = {
  [`${HOME_UNIT}→${SOCIAL_VENUE}`]: [
    { id: 'square/stairs', line: 'Down three flights, past 3A.', share: 1, scene: 'flat' },
    { id: 'square/row', line: 'Along the row, shutters coming down.', share: 3, scene: 'street' },
    { id: 'square/tram', line: 'Over the tram line.', share: 2, scene: 'street' },
    { id: 'square/arrive', line: 'Into Fairlight Square.', share: 2, scene: 'venue' },
  ],
  [`${SOCIAL_VENUE}→${HOME_UNIT}`]: [
    { id: 'home/leave', line: 'Out of the square, ears ringing.', share: 2, scene: 'venue' },
    { id: 'home/row', line: 'Back along the row. Everything shut.', share: 3, scene: 'street' },
    { id: 'home/stairs', line: 'Up three flights, quietly.', share: 1, scene: 'flat' },
  ],
  [`${HOME_UNIT}→${HOSPITAL}`]: [
    { id: 'mend/stairs', line: 'Down the stairs, holding the rail.', share: 1, scene: 'flat' },
    { id: 'mend/row', line: 'Along the row. Slower than usual.', share: 3, scene: 'street' },
    { id: 'mend/arrive', line: 'Through the doors of The Mend.', share: 2, scene: 'street' },
  ],
  [`${HOME_UNIT}→${MARKET_BUILDING}`]: [
    { id: 'market/stairs', line: 'Down three flights.', share: 1, scene: 'flat' },
    { id: 'market/stalls', line: 'Past the stalls at the end.', share: 2, scene: 'market' },
    { id: 'market/arrive', line: 'Into the market hall.', share: 2, scene: 'market' },
  ],
  [`${HOME_UNIT}→${CORNER_SHOP}`]: [
    { id: 'shop/out', line: 'Out the door, nothing in the fridge.', share: 1, scene: 'flat' },
    { id: 'shop/arrive', line: 'The late shelf, still open.', share: 2, scene: 'market' },
  ],
  [`${HOME_UNIT}→${GROCER}`]: [
    { id: 'grocer/out', line: 'Out the door with the list.', share: 1, scene: 'flat' },
    { id: 'grocer/arrive', line: 'The green crate, round the corner.', share: 2, scene: 'market' },
  ],
};

/** The beats for a journey, or the generic ones when none are written. */
export function legsFor(from: string, to: string): readonly BeatCopy[] {
  return ROUTE_LEGS[`${from}→${to}`] ?? GENERIC_LEGS;
}

/** The line for a beat id, or null when the id is not one of ours. */
export function beatLine(id: string): string | null {
  for (const legs of [...Object.values(ROUTE_LEGS), GENERIC_LEGS]) {
    const found = legs.find((leg) => leg.id === id);
    if (found !== undefined) return found.line;
  }
  return null;
}
