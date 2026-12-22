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
  /** Pixels at the foot of a square map that the next turn is written over. */
  stripPx: 24,
  /** Taller than this for its width, the words go under the map; wider than this, beside it. */
  shape: { tall: 1.2, wide: 1.5 },
  /** Marks keep this far in from the map's edge, clear of its round corners. */
  insetPx: 12,
  /** At the wheel the car sits this share of the size below the middle: more road ahead. */
  aheadShare: { foot: 0, drive: 0.28 },
  /** Frames a second. A map does not need the game's own rate. */
  fps: { foot: 15, drive: 24 },
  /** How quickly the map swings round to a new heading, a second. */
  turnRate: 5,
  /** The ground is painted once, at this many pixels a metre at most. */
  sheetPxPerM: 6,
  /** Metres painted past the edge of a place: as far as the driving map looks ahead, or it shows an empty band. */
  sheetMarginM: 98,
  /** How often the follower looks at where the player is. */
  lookMs: 125,
  /** A message about the way stays on the card this long. */
  sayMs: 2600,
} as const;

/**
 * The trail: his own prints, pressed into the ground a few steps ahead of him.
 *
 * Wet and dark on paving and road, a dent in the snow, and a little gold round
 * the next one only. They are laid where his stride will put his feet (`content/gait`), so he walks in them.
 */
export const GUIDE_PRINTS = {
  /** Each foot this far off the middle line, and turned out by this much. */
  sideM: 0.1,
  toeOutRad: 0.14,
  /** Across the square a print is drawn in; the print itself is two thirds of it. */
  sizeM: 0.4,
  /** Steps shown in front of him and behind, and how strong the first and last are. */
  ahead: 20,
  behind: 4,
  farthest: 0.7,
  /** The gold one is never the print he is stepping into, and with the lens behind him it is the first he does not hide. */
  nextFrom: 2,
  /** The colour pressed into each ground, and how much of it. */
  wet: { colour: '#0b0908', opacity: 0.74 },
  snow: { colour: '#5f789d', opacity: 0.92 },
  /** Round the next print only. */
  /* `lift` is over one because it is lit by the street, and has to show in the shade. */
  glow: {
    colour: '#ffc02e',
    lift: 2.4,
    opacity: 0.55,
    sizeM: 0.8,
    grownFromM: 1.6,
    mostGrown: 2.2,
  },
  /** And a pool of it on the ground where the way ends: what the prints lead to. */
  pool: { sizeM: 3.2, opacity: 0.8, nearM: 1.2, farM: 45 },
  /** Clear of the paving's own surface, so the two never fight. */
  liftM: 0.012,
  /** More than this from one corner to another is a kerb, not a slope. */
  mostLeanM: 0.06,
} as const;

/**
 * At the wheel, one soft gold ribbon on the road from the bumper into the
 * turn. Thin enough that the road's own paint is read through it.
 */
export const GUIDE_RIBBON = {
  widthM: 0.95,
  colour: '#ffc02e',
  /** Over one: it is lit by the street, and has to show in the shade and by night. */
  lift: 1.7,
  /** Its own light, for the dark between the lamps. */
  glow: 0.42,
  /** How strong it is at its strongest, which is at a turn, and the share of that elsewhere. */
  opacity: 0.74,
  plain: 0.5,
  turnFromM: 20,
  /** Bright well past it, so with a car over the turn the far side still shows where it goes. */
  turnPastM: 34,
  /** The middle of the car to its bumper. */
  noseM: 2.4,
  /** It has come into the lane by this far ahead. */
  joinM: 7,
  stepM: 0.7,
  reachM: 70,
  /** Fades out over this much at its reach, and over this much at a bay. */
  easeM: 24,
  endM: 2.4,
  /** The most points it is ever made of. */
  spots: 104,
} as const;

/** The pin over the door he is going to, ruled by the screen it is seen on. */
export const GUIDE_MARKER = {
  /** Its own height in the street, metres, where the shares below allow it. */
  heightM: 1,
  /** Never taller than this share of the view, nor smaller than this one. */
  mostShare: 0.08,
  leastShare: 0.045,
  /** The middle of it, above the ground: over a shop's door. */
  overM: 2.7,
  /** Gone when he is this near, whole from here. The door takes over. */
  goneWithinM: 3,
  wholeFromM: 5.5,
  /** Gone when it comes this near the line from the lens to him, clear past this. */
  sightGoneM: 1.1,
  sightClearM: 2,
  /**
   * Out of the picture, it waits at the edge of it on the side the door is, so
   * the prints always lead to something he can see. Shares of the half view:
   * never higher than `top`, where the corner map is.
   */
  edge: { side: 0.82, top: 0.42, bottom: -0.05, metres: 5 },
  /** What he hides of the ground behind him. */
  body: { halfWideM: 0.42, tallM: 1.4 },
  bobM: 0.06,
  bobSeconds: 2.4,
} as const;

/** The door itself, lit as he reaches it. */
export const GUIDE_DOOR = {
  widthM: 1.5,
  heightM: 2.5,
  colour: '#ffcf6a',
  opacity: 0.55,
  /** Seen from down the street, so the prints lead to a light: from nothing at the first metres to this share. */
  farM: 34,
  farShare: 0.5,
  /** And from that share to full, metres from it. */
  fromM: 9,
  fullM: 2,
} as const;

/** The small red hand over the kerb while the figure is red. */
export const GUIDE_HAND = { heightM: 0.42, overM: 1.35, mostShare: 0.05 } as const;
