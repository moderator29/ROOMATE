/**
 * How the guide looks: the reach and pace of the mini map, and
 * the trail on the ground. Pixels and metres; colours are the map's own.
 */

/** On foot the map fills the HUD's square; at the wheel it is larger and turns with the car. */
export type MiniMapMode = 'foot' | 'drive';

export const MINI_MAP = {
  /** Metres from the middle of the map to its edge. */
  reachM: { foot: 42, drive: 62 },
  /** Indoors a room fills it: metres either side of him, at most. */
  roomReachM: 7,
  /** Pixels at the foot of the on-foot map that the next turn is written over. */
  stripPx: 24,
  /** Marks keep this far in from the map's edge, clear of its round corners. */
  insetPx: 12,
  /** At the wheel the car sits this share of the size below the middle: more road ahead. */
  aheadShare: { foot: 0, drive: 0.2 },
  /** Frames a second. A map does not need the game's own rate. */
  fps: { foot: 15, drive: 24 },
  /** How quickly the map swings round to a new heading, a second. */
  turnRate: 5,
  /** The ground is painted once, at this many pixels a metre at most. */
  sheetPxPerM: 6,
  /** Metres of country painted past the edge of a place. */
  sheetMarginM: 24,
  /** How often the follower looks at where the player is. */
  lookMs: 125,
  /** A message about the way stays on the card this long. */
  sayMs: 2600,
} as const;

/** Paw prints on the pavement on foot, chevrons down the lane at the wheel. */
export const GUIDE_TRAIL = {
  foot: { everyM: 0.8, sizeM: 0.72, sideM: 0.24, startM: 0.9, aheadM: 22 },
  drive: { everyM: 4.2, sizeM: 1.5, sideM: 0, startM: 6, aheadM: 90 },
  most: 32,
  /** Metres over which the trail comes up from nothing at each end. */
  easeM: { foot: 3, drive: 12 },
  /** Clear of the paving's own surface, so the two never fight. */
  liftM: 0.035,
  opacity: 0.92,
  /** The marker over the end of the way. */
  /* Nearer the lens than `goneM` it would stand between the player and his raccoon. */
  pin: { sizeM: 0.85, heightM: 1.9, bobM: 0.08, bobSeconds: 2.4, goneM: 5, wholeM: 8 },
} as const;
