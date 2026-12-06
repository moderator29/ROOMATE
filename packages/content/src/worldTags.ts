/**
 * How the room marks what you can use.
 *
 * Presentation tuning rather than simulation tuning — the sim does not know
 * these exist — but §8 is about where numbers live, not which package reads
 * them, and these were scattered through two components with the sizes they
 * assumed written into the comments. One of those assumptions was already
 * two redesigns out of date and was pushing tags off their objects.
 */
export const WORLD_TAGS = {
  /**
   * How many *other* objects the room admits to at once, beyond the one the
   * action button is aimed at. A phone has about a third of its width to
   * spend on this before the room reads as cluttered.
   */
  maxPips: { narrow: 2, wide: 4 },
  /** How far above the raccoon's feet its emote mark floats, in metres. */
  emoteHeight: 1.9,
  /**
   * Two pips closer than this on both axes are reckoned to be on top of one
   * another, and the second steps up behind the first.
   *
   * Measured, not guessed: a pip is one `--touch-min` square, 44px, plus its
   * border. These were 110 x 34, from when a tag was a 120px-wide label with
   * words in it. At that clearance two objects 60px apart were treated as
   * overlapping and the second was lifted 68px off the thing it points at.
   */
  clearX: 50,
  clearY: 46,
  /** Nothing is pushed further than this, so a pip stays near its object. */
  maxSteps: 2,
} as const;
