/**
 * Where bodies stand so a moment can be read at a glance.
 *
 * Two of the experience references are about nothing else. One performer and
 * a ring of watchers is what makes a party read as an event instead of a
 * crowd; a pair turned in towards each other with both faces to the lens is
 * what makes a conversation read as a conversation. Neither is an art
 * problem. Both are arithmetic, and the arithmetic has one fixed input:
 * **`CAMERA.yaw` is 45 and never changes.**
 *
 * What that costs, stated plainly because it cannot be designed away:
 *
 * A raccoon's facing is a bearing with 0 towards +Z, so its forward vector
 * is `(sin f, cos f)`, and the camera sits on bearing 45, so the direction
 * from a raccoon towards the camera is `(sin 45, cos 45)`. A face is visible
 * when the forward vector has a positive component towards the camera, which
 * means `sin f + cos f > 0`, which means `f` must lie between -45 and +135
 * degrees. **Two raccoons looking straight at each other have facings 180
 * degrees apart, so that test can only ever pass for one of them.** A pair
 * that looks each other in the eye photographs one raccoon's back. There is
 * no placement that fixes it, because the problem is the pair of facings and
 * not the pair of positions.
 *
 * So `pairAnchors` in `packages/sim/src/ai/staging.ts` does what the
 * reference photographs do: it stands the pair on the screen-horizontal axis
 * — square across the camera's view direction, where both are in profile —
 * and then toes both of them in towards the camera by `insetDegrees`, which
 * turns two profiles into two three-quarter views. The price is that they are
 * then looking `2 * insetDegrees` apart from each other rather than eye to
 * eye, and `headTurnDegrees` is how that is paid back: the body keeps the
 * three-quarter stance and the neck and head turn towards the partner, off
 * the clip, the way `GESTURE_POSES` already bends bones for a scratch. It
 * costs bone rotations and no draw calls.
 *
 * All of it is tuning, so all of it is here. The geometry is in the sim.
 */

/** The watcher ring: lesson 2 of the experience references, as numbers. */
export const WATCHER_RING = {
  /** How far back a watcher stands from the performer, in metres. */
  radiusMetres: 1.9,
  /**
   * The ring is not a ring. It is an arc centred on the direction *away*
   * from the camera, so watchers stand behind and beside the performer and
   * look back towards the lens as they look at them. A full circle would put
   * half the watchers' backs in frame, which is the exact fault the
   * references avoid.
   */
  arcDegrees: 132,
  /** Past this many, a crowd stops reading as individuals. */
  maxWatchers: 5,
  /**
   * The nearest a watcher may stand to the performer. Below this the ring
   * reads as a scrum, and the flat is small enough for that to happen.
   */
  minRadiusMetres: 1.2,
  /**
   * How far away somebody can be and still be pulled into the ring. Matched
   * to `GESTURES.noticeMetres` on purpose: if they are too far to look up,
   * they are too far to walk over.
   */
  joinMetres: 6.5,
} as const;

/** The anchored pair: lesson 5, as numbers. */
export const PAIR_STAGING = {
  /** How far apart the two stand, in metres. Close enough to be a pair. */
  apartMetres: 1.35,
  /**
   * Degrees each is turned from square-across towards the camera. At 0 both
   * are in profile; at 45 both are facing the lens and neither is facing the
   * other. 26 is a three-quarter view with the shoulders still turned in.
   */
  insetDegrees: 26,
  /**
   * Degrees the neck and head turn back towards the partner, off whatever
   * clip is playing. Paid in bone rotations, never in a new animation.
   */
  headTurnDegrees: 26,
} as const;
