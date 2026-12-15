/**
 * How a raccoon acts with the others in a scene, as numbers: looking at
 * whoever speaks, nodding on a punchline, the ripple of heads turning when
 * something happens, and the mouth flapping to a voice. The client draws
 * them (`apps/client/src/scene/motionLife.ts`, `scene/face/faceDriver.ts`);
 * the scene sets `Motion.lookAt`, `nod`, `burst` and `talk`.
 */

export const LOOK_AT = {
  /** Shares of the turn: the neck and head carry the body of it, the eyes the rest. */
  neck: 0.3,
  head: 0.5,
  eyes: 0.2,
  /** The most the neck and head turn, radians either way: past it the body should turn. */
  maxYaw: 1.1,
  maxPitch: 0.45,
  /** The eye turn, radians, that puts the iris at the edge of its travel. */
  eyeReach: 0.4,
  /** How quickly the head gets there: a damping rate, per second. The eyes lead it. */
  rate: 7,
  /** His eyes, as a share of his height above his feet. */
  eyeShareOfHeight: 0.86,
} as const;

/** A nod on the punchline (`Motion.nod`): down, and back up. */
export const NOD = {
  /** Radians the head drops at the bottom of the nod. */
  depth: 0.2,
  seconds: 0.55,
} as const;

/**
 * The reaction ripple: when something happens, the bystanders react in
 * turn, nearest first. Each one's eyes and head go first, then the body
 * turns to face it.
 */
export const RIPPLE = {
  /** Seconds before the first head turns, and the spread to the last. */
  firstSeconds: 0.2,
  lastSeconds: 0.9,
  /** Seconds between a bystander's head turning and the body following. */
  bodyAfterSeconds: 0.35,
  /** A bystander nearer than this, metres, turns the whole body; further, only the head. */
  bodyWithinMetres: 6,
} as const;

/** How a feeling sits in the body, degrees laid over whatever he is doing. */
export interface MoodPosture {
  /** Forward bend of the spine (positive) or a lean back (negative). */
  readonly spine: number;
  /** The chest: positive caves it in, negative puffs it out. */
  readonly chest: number;
  /** Head down (positive) or up. */
  readonly head: number;
  /** Head tipped to his right (positive) or left. */
  readonly tilt: number;
}

/**
 * Expression drives posture: a sad raccoon slumps, a smug one puffs his
 * chest and tips his head, a guilty one shrinks. Eased in over
 * `POSTURE_SECONDS`, so a change of mood moves the whole body.
 */
export const EXPRESSION_POSTURE: Readonly<Record<string, MoodPosture>> = {
  neutral: { spine: 0, chest: 0, head: 0, tilt: 0 },
  happy: { spine: -2, chest: -4, head: -4, tilt: 3 },
  angry: { spine: 6, chest: 2, head: 4, tilt: 0 },
  embarrassed: { spine: 5, chest: 4, head: 9, tilt: -6 },
  hungry: { spine: 4, chest: 0, head: -2, tilt: 5 },
  frustrated: { spine: 5, chest: 3, head: 6, tilt: 0 },
  surprised: { spine: -5, chest: -5, head: -6, tilt: 0 },
  sleepy: { spine: 8, chest: 5, head: 12, tilt: 7 },
  sad: { spine: 9, chest: 6, head: 13, tilt: -3 },
  guilty: { spine: 6, chest: 5, head: 10, tilt: -5 },
  smug: { spine: -3, chest: -5, head: -5, tilt: 8 },
  asleep: { spine: 0, chest: 0, head: 0, tilt: 0 },
  wink: { spine: -2, chest: -3, head: -2, tilt: 9 },
  'side-eye': { spine: 2, chest: 0, head: 4, tilt: -4 },
};

/** Seconds for the body to settle into a new feeling. */
export const POSTURE_SECONDS = 0.45;
