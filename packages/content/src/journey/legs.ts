/**
 * The stretches a journey is told in: what each one is called, how long it
 * runs for, and which scene it passes through.
 *
 * `packages/sim/src/travel/story.ts` cuts a trip into named beats and deals
 * the journey's own minutes out across them. It handles ids and shares and
 * nothing else — pure, and with no words in it. This is where the words and
 * the shares live, which is `CLAUDE.md` section 8: tuning numbers and copy
 * belong to content, never to the engine.
 *
 * **The scene is why this file matters as much as the copy.** The founder's
 * rule for story mode is that it never mutes the city — it lays a new layer
 * over the world's own bed, and the bed follows the walk beat by beat rather
 * than journey by journey, so you hear the row end and the square open up
 * (`docs/design/STORY-SOUND.md`, layer 1). A leg that did not name its scene
 * would hold the previous beat's bed over itself, and the place the player
 * is standing in is the one place that must always be right.
 *
 * The routes are the world that exists, not a city that does not: Number 14
 * is the player's building on the north block of Market Row, the market
 * block holds the hall and The Late Shelf, and Fairlight Square is one block
 * of the grid given over to the public (`packages/content/src/city/`).
 *
 * Nothing here is country-specific — no real place, currency, landmark or
 * brand — because ROOMATE launches globally and the engine never learns
 * which country it is holding.
 */

import type { AmbientScene } from '../audio.js';

export interface JourneyLegDef {
  /** Stable id. The sim only ever handles this; the words are below. */
  readonly id: string;
  /**
   * This stretch's share of the journey, relative to its siblings. Written
   * on a scale of ten so a leg can be nudged without re-balancing the rest.
   */
  readonly share: number;
  /** Where it happens, so the world's bed can crossfade to it. */
  readonly scene: AmbientScene;
}

/**
 * Leaving home, in four beats.
 *
 * The shares are not equal on purpose. The stairwell is short because a
 * stairwell is short and because the first beat is the one a player sees on
 * every single trip, so it must never outstay itself. The Row is the longest
 * because it is the stretch with the most to look at.
 */
export const LEGS_HOME_TO_MARKET: readonly JourneyLegDef[] = [
  { id: 'journey.leg.stairwell', share: 10, scene: 'flat' },
  { id: 'journey.leg.front-step', share: 12, scene: 'street' },
  { id: 'journey.leg.the-row', share: 30, scene: 'street' },
  { id: 'journey.leg.hall-doors', share: 18, scene: 'market' },
];

/**
 * The same walk backwards, and deliberately not a mirror of it.
 *
 * Coming home is its own trip: you are carrying something, the light has
 * moved, and the last beat is a door rather than a threshold. Reusing the
 * outbound legs reversed would make the fifth round trip of a day feel like
 * one long corridor, which is the failure `beatsToPlay` already guards
 * against in the sim.
 */
export const LEGS_MARKET_TO_HOME: readonly JourneyLegDef[] = [
  { id: 'journey.leg.hall-steps', share: 14, scene: 'market' },
  { id: 'journey.leg.row-back', share: 28, scene: 'street' },
  { id: 'journey.leg.north-block', share: 16, scene: 'street' },
  { id: 'journey.leg.your-landing', share: 12, scene: 'flat' },
];

/** Out to the square: longer, and it opens out rather than closing in. */
export const LEGS_HOME_TO_SQUARE: readonly JourneyLegDef[] = [
  { id: 'journey.leg.stairwell', share: 10, scene: 'flat' },
  { id: 'journey.leg.front-step', share: 12, scene: 'street' },
  { id: 'journey.leg.the-row', share: 26, scene: 'street' },
  { id: 'journey.leg.lampside', share: 20, scene: 'street' },
  { id: 'journey.leg.square-edge', share: 22, scene: 'market' },
];

/** A night out, which is the same ground at a different hour. */
export const LEGS_HOME_TO_VENUE: readonly JourneyLegDef[] = [
  { id: 'journey.leg.stairwell', share: 10, scene: 'flat' },
  { id: 'journey.leg.front-step', share: 12, scene: 'street' },
  { id: 'journey.leg.lit-row', share: 28, scene: 'street' },
  { id: 'journey.leg.the-door', share: 16, scene: 'venue' },
];

/**
 * Every route, by id, so a screen looks one up rather than importing four
 * constants and choosing between them in a component.
 */
export const JOURNEY_ROUTES: Readonly<Record<string, readonly JourneyLegDef[]>> = {
  'home-to-market': LEGS_HOME_TO_MARKET,
  'market-to-home': LEGS_MARKET_TO_HOME,
  'home-to-square': LEGS_HOME_TO_SQUARE,
  'home-to-venue': LEGS_HOME_TO_VENUE,
};

/**
 * What each beat says while it runs.
 *
 * One short line each, under twelve words, in the game's own voice: plain,
 * concrete, funny where it fits and never straining for it (`CLAUDE.md`
 * section 6). They are written to be read at a glance on a 390 px screen
 * while a raccoon walks, which is why none of them is a sentence a player
 * has to finish before the beat turns.
 *
 * The whole story has to read with the sound off — the chip, the ring and
 * these lines carry it, and the audio is the second telling.
 */
export const JOURNEY_LEG_COPY = {
  'journey.leg.stairwell': 'Down five flights. The light is still broken.',
  'journey.leg.front-step': 'Out the front. The street is already busy.',
  'journey.leg.the-row': 'Along the Row. Someone is selling something.',
  'journey.leg.hall-doors': 'The hall doors. Warm air, and a lot of noise.',
  'journey.leg.hall-steps': 'Out of the hall, arms full.',
  'journey.leg.row-back': 'Back down the Row. Slower this way.',
  'journey.leg.north-block': 'The north block. Nearly there.',
  'journey.leg.your-landing': 'Your landing. The door sticks.',
  'journey.leg.lampside': 'Through Lampside. Quieter here.',
  'journey.leg.square-edge': 'The square opens up.',
  'journey.leg.lit-row': 'The Row, lit up. Different crowd at night.',
  'journey.leg.the-door': 'The door. Someone knows your name.',
} as const;

/**
 * One beat's line, by its id.
 *
 * Returns `undefined` rather than the id when a leg has no line, so a screen
 * shows nothing instead of showing `journey.leg.the-row` to a player. The
 * test above makes that unreachable; this is what keeps it unreachable if
 * somebody adds a leg and forgets its words.
 */
export function legLine(id: string): string | undefined {
  return Object.hasOwn(JOURNEY_LEG_COPY, id)
    ? JOURNEY_LEG_COPY[id as keyof typeof JOURNEY_LEG_COPY]
    : undefined;
}

/**
 * How long a stretch has to be on screen to be worth telling.
 *
 * A story is told over the seconds the player actually watches, not over the
 * sim minutes, and the number of stretches has to fit those seconds. A walk
 * or a taxi is up for two at the most (`TRAVEL_PLAYBACK`), which is one line:
 * the last stretch, the one that arrives.
 *
 * `shortestSeconds` is that floor, measured as reading time rather than
 * guessed: twelve words at a glance.
 */
export const STORY_BEAT = {
  shortestSeconds: 1.4,
  fewest: 1,
} as const;

/**
 * The one line of a journey too short for stretches, by how he goes and then
 * by where to. It is read in a second or so beside the place's name, so it is
 * twenty letters at the most and never cut.
 */
export const JOURNEY_SHORT_LINES = {
  taxi: 'Door to door. Fancy.',
  longwalk: 'Your feet remember.',
  home: 'Home. Shoes off.',
  street: 'Back on the Row.',
  square: 'Into the square.',
  venue: 'You can hear it.',
  there: 'Nearly there.',
} as const;
