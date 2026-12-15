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
