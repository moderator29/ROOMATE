/**
 * Timing the heads-up display runs on.
 *
 * Presentation tuning rather than simulation tuning, but §8 is about where
 * numbers live and not about which package reads them: these were typed into
 * the components that use them, where nobody tuning the feel of the game
 * would think to look.
 */

import { coins } from './money.js';

/**
 * The curtain the HUD holds up while three.js builds the flat.
 *
 * Filmed frame by frame on a phone: below `minMs` the curtain reads as a
 * flash rather than a cover, and `liftMs` is how long the room has to fade
 * up under it. `maxMs` is the promise that it is never a cage — however
 * slow the scene is, the curtain is gone by then.
 */
export const HUD_CURTAIN = {
  /** The shortest the curtain is ever up, in milliseconds. */
  minMs: 260,
  /** The longest, however slow the scene is. */
  maxMs: 2600,
  /**
   * The longest it waits for the cast once the room is drawn: the player's
   * raccoon and every roommate in the room.
   */
  playerMaxMs: 25000,
  /** How long the room takes to fade up once the curtain starts lifting. */
  liftMs: 420,
} as const;

/**
 * The first minute's HUD. A new player starts with the stick and the way out,
 * and each part of the interface comes in when the tour reaches it, or after
 * this many seconds in the room at the latest, so a tour that stalls never
 * keeps a control from anybody. Everything is in by the last one.
 */
export const HUD_FIRST_MINUTE = {
  /** The key that does things to things. */
  act: 15,
  /** How he is, the hour and the purse. */
  self: 30,
  /** What to do next, and the way to it. */
  errand: 45,
  /** The phone, and putting the buttons away. */
  phone: 60,
  /** Do and React. */
  all: 75,
} as const;

/** Until he has finished this many missions, the flat's card offers him the story before the house's goals. */
export const STORY_FIRST_MISSIONS = 2;

/** The order of the Go sheet (`hud/go/goPlaces.ts`): what he needs now, then what is near. */
export const GO_ORDER = {
  /** Hunger under this, and somewhere to eat comes first. A little before his stomach says so. */
  hungryBelow: 45,
  /** Under this many Coins, and paid work comes first. */
  poorBelowMinor: coins(150),
  /** How many places each need may raise. */
  raised: 2,
} as const;
