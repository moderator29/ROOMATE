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

/**
 * The trail: his own prints, pressed into the ground a few steps ahead of him.
 *
 * Wet and dark on paving and road, a dent in the snow, and a little gold round
 * the next one only. They are laid at his own step, so he walks in them.
 */
export const GUIDE_PRINTS = {
  /** One foot to the other, metres: the step the footfalls are heard at. */
  stepM: 0.42,
  /** Each foot this far off the middle line, and turned out by this much. */
  sideM: 0.1,
  toeOutRad: 0.14,
  /** Across the square a print is drawn in; the print itself is two thirds of it. */
  sizeM: 0.4,
  /** Steps shown in front of him and behind, and how strong the first and last are. */
  ahead: 11,
  behind: 4,
  nearest: 1,
  farthest: 0.45,
  /** The next one to light is this many steps on: nearer than that he is standing on it. */
  nextFrom: 1.6,
  /** The colour pressed into each ground, and how much of it. */
  wet: { colour: '#0b0908', opacity: 0.74 },
  snow: { colour: '#5f789d', opacity: 0.92 },
  /** Round the next print only. */
  /* `lift` is over one because it is lit by the street, and has to show in the shade. */
  glow: { colour: '#ffc02e', lift: 2.4, opacity: 0.55, sizeM: 0.8 },
  /** Clear of the paving's own surface, so the two never fight. */
  liftM: 0.012,
} as const;

/** At the wheel, worn gold chevrons down the lane. */
export const GUIDE_CHEVRONS = {
  everyM: 4.2,
  sizeM: 1.5,
  startM: 6,
  aheadM: 90,
  easeM: 12,
  colour: '#ffc02e',
  opacity: 0.8,
} as const;

/** The pin over the door he is going to, ruled by the screen it is seen on. */
export const GUIDE_MARKER = {
  /** Its own height in the street, metres, where the shares below allow it. */
  heightM: 1,
  /** Never taller than this share of the view, nor smaller than this one. */
  mostShare: 0.08,
  leastShare: 0.035,
  /** The middle of it, above the ground: over a shop's door. */
  overM: 2.7,
  /** Gone when he is this near, whole from here. The door takes over. */
  goneWithinM: 3,
  wholeFromM: 5.5,
  /** Gone when it comes this near the line from the lens to him, clear past this. */
  sightGoneM: 1.1,
  sightClearM: 2,
  bobM: 0.06,
  bobSeconds: 2.4,
} as const;

/** The door itself, lit as he reaches it. */
export const GUIDE_DOOR = {
  widthM: 1.5,
  heightM: 2.5,
  colour: '#ffcf6a',
  opacity: 0.55,
  /** From nothing at the first to full at the second, metres from it. */
  fromM: 3.6,
  fullM: 2,
} as const;

/** The small red hand over the kerb while the figure is red. */
export const GUIDE_HAND = { heightM: 0.42, overM: 1.35, mostShare: 0.05 } as const;
