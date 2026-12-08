/**
 * The camera's arithmetic, with no React and no three.js scene in it.
 *
 * Where the camera sits for a given framing, how far down it looks at a
 * given viewport, how close it may come before the lens would be inside a
 * wall, and how much of the player's drift it takes up. The rig in
 * `CameraRig.tsx` owns the state and the frame loop; everything that can be
 * checked by a test instead of by eye lives here.
 */

import {
  CAMERA,
  CAMERA_FEEL,
  CAMERA_LADDER,
  CAMERA_READABILITY,
  CAMERA_ZOOM,
  type ZoomTuning,
} from '@roomate/content';
import { Vector3 } from 'three';

export const DEG = Math.PI / 180;

/**
 * How far above the horizon the camera sits, in degrees.
 *
 * Reference 04 looks into the room from a little above standing height: you
 * read the wall panelling as wall, the floor is foreshortened, and a raccoon
 * standing on it is a character rather than a shape seen from above. Steeper
 * than that and the flat reads as a plan view, which was the one real gap
 * between what we draw and what the reference shows.
 *
 * Both angles live in `packages/content` with the rest of `CAMERA`, and the
 * blend between them is here.
 */
export function pitchForAspect(aspect: number): number {
  const { portraitAspect, landscapeAspect, pitchPortrait, pitchLandscape } = CAMERA;
  const t = (aspect - portraitAspect) / (landscapeAspect - portraitAspect);
  const clamped = Math.min(Math.max(t, 0), 1);
  return pitchPortrait + (pitchLandscape - pitchPortrait) * clamped;
}

/**
 * Where the camera sits for a given focus point and distance.
 *
 * `yawDegrees` is the compass bearing of the offset, 0 towards +Z, turning
 * the same way as a raccoon's facing. It defaults to the house bearing in
 * `CAMERA.yaw`, which every apartment reference is shot at; a camera view
 * that follows the player passes their own bearing instead.
 */
export function cameraOffset(
  distance: number,
  pitchDegrees: number,
  yawDegrees: number = CAMERA.yaw,
): Vector3 {
  const pitch = pitchDegrees * DEG;
  const yaw = yawDegrees * DEG;
  const horizontal = Math.cos(pitch) * distance;
  return new Vector3(
    Math.sin(yaw) * horizontal,
    Math.sin(pitch) * distance,
    Math.cos(yaw) * horizontal,
  );
}

/**
 * How far back the camera has to sit to keep a framing's width in frame at
 * this viewport, clamped so a very tall or very wide window still looks like
 * a room. A phone in portrait has little horizontal field, so it pulls back;
 * a wide desktop window comes in closer.
 */
export function distanceForAspect(aspect: number, tuning: ZoomTuning = CAMERA_ZOOM.close): number {
  const halfFov = (CAMERA.fov / 2) * DEG;
  const ideal = tuning.framedWidth / (2 * aspect * Math.tan(halfFov));
  return Math.min(Math.max(ideal, tuning.distanceNear), tuning.distanceMid);
}

/**
 * The shortest distance that still keeps the lens above everything in the
 * flat. The camera rises as it pulls back — its height is `sin(pitch)` times
 * the distance — so one division is the whole collision test: above
 * `CAMERA_FEEL.clearHeight` there is no wall, no wardrobe and no fridge left
 * to clip through, whatever the player pinches to and wherever they walk.
 */
export function clearDistance(pitchDegrees: number, focusY: number): number {
  const rise = Math.sin(pitchDegrees * DEG);
  if (rise <= 0.001) return 0;
  return Math.max(0, (CAMERA_FEEL.clearHeight - focusY) / rise);
}

/** The furthest the ladder can ever ask for: the top stop's own ceiling. */
const CEILING = CAMERA_LADDER.reduce((most, stop) => Math.max(most, stop.distanceMid), 0);

/**
 * How tall the raccoon is on screen, in CSS pixels, from this far back.
 *
 * He is a vertical thing seen by a camera tilted down, so what reaches the
 * frame is his height times the cosine of the pitch; the rest is the ordinary
 * perspective division. This is the number the founder's screenshot was
 * missing — on that frame it works out at under three pixels.
 */
export function characterPixels(
  viewportHeightPx: number,
  distance: number,
  pitchDegrees: number,
): number {
  if (distance <= 0) return viewportHeightPx;
  const standing = CAMERA_READABILITY.characterHeight * Math.cos(pitchDegrees * DEG);
  const visible = 2 * distance * Math.tan((CAMERA.fov / 2) * DEG);
  return (viewportHeightPx * standing) / visible;
}

/**
 * The furthest back the camera may ever sit on this screen and still leave a
 * readable raccoon in the frame. `characterPixels` rearranged for distance.
 */
export function readableDistance(viewportHeightPx: number, pitchDegrees: number): number {
  const standing = CAMERA_READABILITY.characterHeight * Math.cos(pitchDegrees * DEG);
  if (standing <= 0) return 0;
  const perPixel = 2 * Math.tan((CAMERA.fov / 2) * DEG) * CAMERA_READABILITY.minCharacterPx;
  return (viewportHeightPx * standing) / perPixel;
}

/**
 * Holds a distance above the flat's walls and inside the ladder's reach, and
 * no further out than the screen can keep the raccoon readable.
 *
 * The wall clearance is the hard one and wins: a lens inside a wardrobe is a
 * broken frame, where a raccoon a few pixels short of the ideal is only a
 * small one. The two only ever argue on a window too short to play in.
 */
export function clampDistance(
  distance: number,
  pitchDegrees: number,
  focusY: number,
  viewportHeightPx?: number,
): number {
  const floor = clearDistance(pitchDegrees, focusY);
  const ceiling =
    viewportHeightPx === undefined
      ? CEILING
      : Math.min(CEILING, readableDistance(viewportHeightPx, pitchDegrees));
  return Math.max(Math.min(distance, ceiling), floor);
}

/**
 * How far the far plane has to be for a given camera distance.
 *
 * The flat is drawn with a 100 metre far plane and decals two millimetres
 * apart on the floor, and that pair only works because the range is small.
 * So the far plane stays exactly where it has always been while the camera
 * is anywhere near the flat, and only doubles once the ladder climbs past
 * it — which cannot happen until a world is registered to climb to. It
 * doubles rather than tracking the distance, so the projection matrix is
 * rebuilt a handful of times in a session and never once a frame.
 */
export function farPlaneFor(distance: number): number {
  const wanted = distance * 3;
  let far = 100;
  while (far < wanted && far < 8000) far *= 2;
  return far;
}

/**
 * How much of the gap to the raccoon the camera closes, given how far it has
 * drifted. Zero inside the slack, so a step, a turn or a nudge against the
 * sofa leaves the room still; rising smoothly through the falloff band, so
 * there is no edge where the camera suddenly starts moving; and one once the
 * raccoon is clearly walking, so a walk ends with them centred rather than
 * permanently off to one side.
 */
export function followFraction(gap: number, deadzone: number, falloff: number): number {
  if (gap <= 1e-6) return 0;
  const over = gap - deadzone;
  if (over <= 0) return 0;
  const relax = Math.min(1, over / Math.max(falloff, 1e-6));
  const trail = deadzone * (1 - relax);
  return Math.min(1, Math.max(0, (gap - trail) / gap));
}
