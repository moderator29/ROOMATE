/**
 * Timing the heads-up display runs on.
 *
 * Presentation tuning rather than simulation tuning, but §8 is about where
 * numbers live and not about which package reads them: these were typed into
 * the components that use them, where nobody tuning the feel of the game
 * would think to look.
 */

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
