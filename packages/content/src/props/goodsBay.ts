/** The shelving itself: kept from the goods' tables, so an empty bay can be drawn without them. */

/**
 * One bay of shop shelving, in metres at the raccoon's scale: the decks are
 * the height of each shelf's top face, lowest first.
 */
export const GOODS_BAY = {
  width: 1.8,
  depth: 0.4,
  height: 1.54,
  decks: [0.12, 0.47, 0.8, 1.13],
  /** Thickness of a shelf, a side panel and the back. */
  board: 0.024,
  side: 0.03,
  back: 0.018,
  /** Air between two things side by side, and between a row and the one behind. */
  gap: 0.022,
  rowGap: 0.014,
  /** The widest a thing may be and still be given a second facing. */
  facingUnder: 0.14,
  /** Radians a thing may be turned off square, so a shelf is not a parade. */
  jitter: 0.07,
} as const;
