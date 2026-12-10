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
   * The ceiling for an object's own mark, in metres.
   *
   * A mark hangs a little above the thing it points at, which is right for
   * a rug or a sofa and wrong for a door. The front door is two metres
   * tall, so its mark sat at 2.28m — above the cut-down wall, against the
   * sky, apparently attached to nothing. It is the first thing your eye
   * finds in the iPad and desktop frames.
   *
   * 1.9 is deliberately the same as `emoteHeight`: a mark over a door and
   * a mark over a raccoon's head then hang at one height, which reads as a
   * rule rather than an accident. Nothing short is affected — the tallest
   * object this touches is the shower at 2.1m.
   */
  markCeiling: 1.9,
  /**
   * The floor for an object's own mark, in metres.
   *
   * The ceiling fixed the tall things; the short things were worse. A mark
   * hangs a little above the thing it points at, so a doormat at 0.01m and a
   * pair of slippers at 0.1m hung their marks at about 0.3m — and the camera
   * looks down from 45 degrees, so a mark that low on an object the raccoon
   * is standing on projects onto his chest and his face. In the phone frame
   * the hall mat's mark sat over The Boss's eye.
   *
   * It has to clear the top of a raccoon's head with room for the pip's own
   * height, and stay under the ceiling, so a mark is never confused with the
   * emote at 1.9. It was 1.45 against a 1.1 m raccoon; on 9 December
   * `CAMERA_READABILITY.characterHeight` went to 1.6 and that put his ears
   * through it, so it rises with him and keeps the same hand's breadth of
   * air over his head.
   */
  markFloor: 1.8,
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

/**
 * The arrows that point at a roommate who has walked out of shot.
 *
 * All in CSS pixels, and all of them measured against the HUD rather than
 * chosen: the top is clear of the clock pill and the needs card, the bottom
 * is clear of the thumb zone, and on a narrow screen the quest card and the
 * action cluster own so much of the lower frame that an arrow is kept to
 * the upper part of it instead.
 */
export const OFFSCREEN_MARKS = {
  /** How far inside the frame an arrow parks. */
  inset: 26,
  /** The band at the top the arrows stay out of: clock, coins, needs. */
  topSafe: 120,
  /** The band at the bottom the thumbs own. */
  thumbHeight: 200,
  /** At or below this width the lower frame belongs to the cards. */
  narrowWidth: 480,
  /** On a narrow screen, how far down the frame an arrow may go. */
  narrowFloor: 0.56,
} as const;
