/**
 * Story mode's camera and its two waits, as numbers and words.
 *
 * `docs/design/STORY-MODE.md` §2: the story camera is "low, wide, behind and
 * slightly beside. It is not the play camera. It is a camera that has been
 * told where to look." These are the shots it is told to take. The client
 * turns one into a pose (`story/cinema/shotPose.ts`); the camera rig eases
 * onto that pose and back off it, so nothing here is ever a cut.
 *
 * The 14 December reference frames are the brief: a lens near eye height
 * looking down a street, buildings rising on both sides, never the old
 * overhead three-quarter. So every shot is shallow, and the walk shot puts
 * the raccoon in the lower third with the street opening out ahead.
 */

/** The shots story mode can ask for. */
export type StoryShotId = 'walk' | 'arrive' | 'scene';

export interface StoryShotDef {
  /** Degrees above the horizon the lens looks down from. Low is the point. */
  readonly pitchDeg: number;
  /** Metres from the raccoon to the lens. */
  readonly distance: number;
  /**
   * Degrees the lens swings off straight-behind, to the raccoon's right.
   * "Behind and slightly beside": a shoulder, never a wall of back.
   */
  readonly sideDeg: number;
  /** Metres above the ground the lens looks at. */
  readonly lookHeight: number;
  /**
   * How far ahead of the raccoon the lens looks, in metres, along the way it
   * is going. A walk shot looks down the street, not at the raccoon's ears.
   */
  readonly leadM: number;
  /** How long the rig takes to ease onto this shot, in milliseconds. */
  readonly easeMs: number;
}

export const STORY_SHOTS: Readonly<Record<StoryShotId, StoryShotDef>> = {
  /* On the way: low behind the shoulder, the street opening out ahead. */
  walk: { pitchDeg: 11, distance: 5.4, sideDeg: 22, lookHeight: 1.1, leadM: 4, easeMs: 700 },
  /* Arriving: a touch higher and wider, so the place is in the frame too. */
  arrive: { pitchDeg: 16, distance: 7.5, sideDeg: 35, lookHeight: 1.4, leadM: 2, easeMs: 900 },
  /* A dialogue scene: close and level, the speaker's face to the lens. */
  scene: { pitchDeg: 8, distance: 3.6, sideDeg: 150, lookHeight: 0.9, leadM: 0, easeMs: 600 },
};

/** How long the arrival shot holds before the play camera takes back over. */
export const STORY_ARRIVE_HOLD_MS = 1600;

/**
 * The thrown arc from the raccoon to where it is going, and the ring it lands
 * in. STORY-MODE.md §2: "a thin white arc springs from the raccoon to the
 * target and lands in a white ellipse on the ground ... so it reads over
 * clutter and at any camera angle."
 */
export const STORY_ARC = {
  /** Peak height as a share of the throw's length. */
  rise: 0.28,
  /** The lowest the peak may sit, in metres, so a short throw still arcs. */
  minPeakM: 1.2,
  /** The highest, so a long throw does not leave the frame. */
  maxPeakM: 7,
  /** Metres above the ground both ends sit, clear of kerbs and floor decals. */
  liftM: 0.06,
  /** The ring on the ground, in metres. */
  ringInnerM: 0.62,
  ringOuterM: 0.8,
  /** Screen pixels of line width. */
  lineWidthPx: 3,
  /** How see-through the arc and ring are. */
  opacity: 0.9,
  /** Seconds for the ring's breathe, so it reads as a target not a decal. */
  pulseSeconds: 1.4,
} as const;

/**
 * Steering the raccoon along a journey it is watching.
 *
 * The walk is the client driving the same mover the stick drives, towards
 * the destination's own landing. The journey still lands where the plan
 * says; the walk is what the player watches on the way.
 */
export const STORY_WALK = {
  /** Closer than this to the landing and the raccoon stops walking. */
  stopM: 1.2,
  /** Further than this and there is no walk: the place is out of sight. */
  maxM: 90,
  /** A walk of more than this many metres runs rather than walks. */
  runOverM: 8,
} as const;

/**
 * "Finding people" (STORY-MODE.md §2b) is a network wait nobody can time.
 *
 * So it is told as beats that each stand on their own — the raccoon's own
 * search — and the last of them, finding somebody, is only ever ticked when
 * the room really answered. The walk beats pace themselves; the find holds
 * until the connection says so.
 */
export const FINDING_BEATS: readonly string[] = [
  'Out the door',
  'Down the steps',
  'Looking up the row',
];

export const FINDING_COPY = {
  /** The beat that is only ticked when somebody is really there. */
  found: 'Found them',
  /** Holding on the last walk beat while the room is slow. */
  holding: 'Still looking',
  /** Back after a dropped connection. */
  rejoining: 'Back in a moment',
  /** Other players, and only them: the street is full of raccoons either way. */
  failed: 'No players found',
  /** The failed chip is one key: tapping it looks again. */
  retry: 'No players found. Tap to look again.',
} as const;

export const FINDING_PACE = {
  /** Seconds each walk beat runs before the next one starts. */
  beatSeconds: 1.3,
  /** Seconds the found beat stays ticked before the chip turns into the head count. */
  foundSeconds: 1.1,
  /** Out of doors, how long the failure stands before it leaves the street to itself. */
  failedSeconds: 6,
} as const;
