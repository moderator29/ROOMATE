/**
 * Knocking at a door: when the knuckles land, and how far off he stands.
 *
 * The recorded knock is four quick raps, so the clip is four quick raps at
 * the same pace and the recording is played once, on the first. It used to
 * be three slow ones with the recording played on each: twelve raps for
 * three, and a fist that stopped short of the wood (17 December: "the
 * knocking does not feel like they knocking").
 */

import type { CharacterId } from '../characters.js';

export const DOOR_KNOCK_RAPS = {
  /** Seconds into `door-knock` the recording starts: the first rap. */
  soundAt: 0.55,
  /** The recording's own beat, seconds from rap to rap. */
  every: 0.26,
  count: 4,
  /** The whole clip: the raps, the paw down, and the wait for an answer. */
  seconds: 2.4,
} as const;

/**
 * How far ahead of his feet each raccoon's knuckles land, metres: he stands
 * this far off the leaf. Measured off the posed models; `knock.test.ts` in
 * the client holds it to them.
 */
export const KNOCK_REACH_M: Readonly<Partial<Record<CharacterId, number>>> = {
  boss: 0.37,
  billpayer: 0.47,
  freeloader: 0.5,
  bosslady: 0.31,
  landlord: 0.46,
  cryptodegen: 0.4,
  nightowl: 0.39,
  gymbro: 0.39,
  rider: 0.44,
  shopkeeper: 0.38,
  cook: 0.44,
  server: 0.48,
  caretaker: 0.43,
  meterreader: 0.5,
  nurse: 0.25,
  student: 0.31,
  influencer: 0.44,
  musician: 0.4,
  techbro: 0.47,
  banker: 0.42,
};
export const KNOCK_REACH_DEFAULT_M = 0.43;
