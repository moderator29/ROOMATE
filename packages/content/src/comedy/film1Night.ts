/**
 * Film 1's night reel: the 3am kitchen thief, the game's own showcase.
 *
 * The scene is exactly what the game plays (`kitchen3amPlay`): the player's
 * raccoon sneaks to the fridge, is caught, the beat freezes on the five
 * answers, a thumb picks one and its ending plays. The freeze is held for
 * `FILM1_NIGHT_HOLD.seconds` of film while the scene clock stands still, the
 * way the game holds it while the player chooses.
 */

import type { CharacterId } from '../characters.js';
import type { ChoiceKind } from './types.js';
import type { FilmHold, ReelScript } from './film.js';
import { KITCHEN_3AM_FREEZE, kitchen3amPlay, type Kitchen3amCast } from './kitchen3amPlay.js';

/** The player is the thief, as in the game; the Gym Bro owns the food. */
export const FILM1_NIGHT_CAST: Kitchen3amCast = {
  thief: 'nightowl' satisfies CharacterId,
  owner: 'gymbro',
  third: 'billpayer',
};

const ANSWER: ChoiceKind = 'amends';

export const FILM1_NIGHT_HOLD: FilmHold = {
  at: KITCHEN_3AM_FREEZE,
  seconds: 5.5,
  bit: 'midnight-thief',
  answer: ANSWER,
};

export const FILM1_NIGHT = kitchen3amPlay(FILM1_NIGHT_CAST, {
  choice: 'amends',
  landed: true,
}).scene;

/** Film seconds: the scene, plus the held freeze. */
export const FILM1_NIGHT_SECONDS = FILM1_NIGHT.seconds + FILM1_NIGHT_HOLD.seconds;

const tapAt = FILM1_NIGHT_HOLD.at + FILM1_NIGHT_HOLD.seconds - 1.2;

export const FILM1_NIGHT_SCRIPT: ReelScript = {
  player: FILM1_NIGHT_CAST.thief,
  day: 3,
  minutes: [3 * 60 + 19, 3 * 60 + 27],
  purseMinor: 10_000,
  meters: { health: [74, 74], hunger: [22, 40], sanity: [58, 50] },
  rooms: [
    { t: 0, name: 'Hall' },
    { t: 4.5, name: 'Kitchen' },
  ],
  /* The freeze and the ending play with the HUD stepped back, as in the game. */
  closeUps: [{ from: FILM1_NIGHT_HOLD.at - 0.6, to: FILM1_NIGHT_SECONDS }],
  stick: [{ from: 0.2, to: 5.8 }],
  taps: [{ t: tapAt, target: `comedy-answer-${ANSWER}` }],
  typing: [],
};

/** Scene seconds for a film second: the clock stands still through the hold. */
export function heldSceneTime(hold: FilmHold, filmSeconds: number): number {
  if (filmSeconds < hold.at) return filmSeconds;
  if (filmSeconds < hold.at + hold.seconds) return hold.at;
  return filmSeconds - hold.seconds;
}
