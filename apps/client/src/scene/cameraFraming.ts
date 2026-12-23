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
  CAMERA_FOLLOW,
  CAMERA_INDOOR,
  CAMERA_LADDER,
  CAMERA_READABILITY,
  CAMERA_STREET,
  CAMERA_SUBJECT,
  CAMERA_ZOOM,
  type FollowKind,
  type OutdoorFrame,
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
  const { pitchPortrait, pitchLandscape } = CAMERA;
  return pitchPortrait + (pitchLandscape - pitchPortrait) * aspectBlend(aspect);
}

/**
 * How landscape this window is: 0 at the portrait aspect in `CAMERA` and
 * below, 1 at the landscape one and above, and a straight line between.
 *
 * The pitch and the distance both answer the shape of the window, and they
 * have to answer it the same way or the camera changes in two directions at
 * once on a rotation. One blend, used twice.
 */
export function aspectBlend(aspect: number): number {
  const { portraitAspect, landscapeAspect } = CAMERA;
  const t = (aspect - portraitAspect) / (landscapeAspect - portraitAspect);
  return Math.min(Math.max(t, 0), 1);
}

/** A straight line from the upright value to the sideways one, on the window's shape. */
function shaped(upright: number, sideways: number, aspect: number): number {
  return upright + (sideways - upright) * aspectBlend(aspect);
}

/** How far back a lens stands for him to take a share of the screen's height, in metres. */
export function armForShare(share: number, pitchDegrees: number, fovDegrees: number): number {
  const tall = CAMERA_SUBJECT.height * Math.cos(pitchDegrees * DEG);
  return tall / (2 * Math.tan((fovDegrees / 2) * DEG) * Math.max(share, 1e-3));
}

/** The share of the screen he takes at rest: the chosen preset. */
export function restShare(): number {
  const presets: Readonly<Record<string, number>> = CAMERA_SUBJECT.presets;
  return presets[CAMERA_SUBJECT.rest] ?? CAMERA_SUBJECT.presets.roomInView;
}

/**
 * The low indoor camera on this window: `CAMERA_INDOOR`'s lens, upright to
 * sideways, and the three arms that give him `CAMERA_SUBJECT`'s shares of
 * the screen through that lens. `rest` overrides the share at rest, for
 * measuring one preset against another.
 */
export function indoorLens(
  aspect: number,
  rest: number = restShare(),
): {
  readonly pitch: number;
  readonly fov: number;
  readonly aimHeight: number;
  /** Metres the aim stands to the side of him, toward the action keys. */
  readonly sideShift: number;
  /** The arm at the room stop (rest), at the close stop, and zoomed out as far as the low camera goes, in metres. */
  readonly roomArm: number;
  readonly closeArm: number;
  readonly farArm: number;
} {
  const { upright, pitch, fov, aimHeight, sideShift } = CAMERA_INDOOR;
  const lensPitch = shaped(upright.pitch, pitch, aspect);
  const lensFov = shaped(upright.fov, fov, aspect);
  return {
    pitch: lensPitch,
    fov: lensFov,
    aimHeight: shaped(upright.aimHeight, aimHeight, aspect),
    sideShift: shaped(upright.sideShift, sideShift, aspect),
    roomArm: armForShare(rest, lensPitch, lensFov),
    closeArm: armForShare(Math.max(CAMERA_SUBJECT.nearest, rest), lensPitch, lensFov),
    farArm: armForShare(Math.min(CAMERA_SUBJECT.farthest, rest), lensPitch, lensFov),
  };
}

/** The follow camera in one kind of place, on this window: its arm in metres, its tilt and its lens in degrees. */
export function followFrame(
  kind: FollowKind,
  aspect: number,
  share?: number,
): {
  readonly arm: number;
  readonly tilt: number;
  readonly fov: number;
  /** The lens held in as close as it goes: see `CAMERA_FOLLOW.widest`. */
  readonly widest: number;
  /** How far to his right it looks, held in close. */
  readonly leans: number;
} {
  const { widest } = CAMERA_FOLLOW;
  const { upright, wide, tilt, share: own, wideShare } = CAMERA_FOLLOW.profiles[kind];
  const fov = shaped(upright, wide, aspect);
  return {
    arm: armForShare(share ?? shaped(own, wideShare, aspect), tilt, fov),
    tilt,
    fov,
    widest: shaped(widest.upright, widest.wide, aspect),
    leans: shaped(0, CAMERA_FOLLOW.leansWide, aspect),
  };
}

/** The camera out of doors: a lens and where it stands from the point the scene watches. */
export interface OutdoorLens {
  readonly distance: number;
  readonly pitch: number;
  readonly fov: number;
  /** Metres the aim is above the point the scene watches. */
  readonly aimLift: number;
  /** Metres the aim stands to the side of him, so he is off the middle by the frame's share. */
  readonly sideShift: number;
}

/**
 * The lens that lands the horizon and the raccoon where the frame says.
 *
 * Where the horizon falls depends on the pitch alone, so it gives the pitch.
 * A point `y` up on him, `D` away along the ground from a lens `H` up, falls
 * at a known share of the screen when `H - y` is `D` times a slope that
 * share fixes; his feet and his ears give two of those, and `D` and `H`
 * come out of them. Nothing is searched for.
 */
export function lensFor(frame: OutdoorFrame, fov: number, aspect: number): OutdoorLens {
  const tall = 2 * Math.tan((fov / 2) * DEG);
  const pitch = Math.atan((0.5 - frame.horizon) * tall);
  const slope = (down: number): number => Math.tan(pitch + Math.atan((down - 0.5) * tall));
  const feet = slope(frame.feet);
  const ears = slope(frame.feet - frame.subject);
  const back = CAMERA_SUBJECT.height / (feet - ears);
  const up = back * feet;
  /* Level with his chest, straight ahead of the lens: what the width is measured at. */
  const deep = back * Math.cos(pitch) + (up - CAMERA_SUBJECT.height / 2) * Math.sin(pitch);
  return {
    distance: back / Math.cos(pitch),
    pitch: pitch / DEG,
    fov,
    aimLift: up - back * Math.tan(pitch) - CAMERA_STREET.watched,
    sideShift: frame.aside * tall * aspect * deep,
  };
}

/** The camera out of doors on this window. `square` is how much of the way from a street's picture to a square's, 0 to 1. */
export function streetLens(aspect: number, square = 0): OutdoorLens {
  const { frame, fov, upright } = CAMERA_STREET;
  const mix = (key: keyof OutdoorFrame): number =>
    frame.street[key] + (frame.square[key] - frame.street[key]) * square;
  return lensFor(
    {
      horizon: mix('horizon'),
      subject: mix('subject'),
      feet: mix('feet'),
      aside: mix('aside'),
    },
    shaped(upright.fov, fov, aspect),
    aspect,
  );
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
 * How far back the camera sits at this viewport.
 *
 * A window wider than it is tall plays at the framing's landscape distance;
 * a tall one pulls back to its portrait distance, because a tall window sees
 * a narrow slice of the room and has to stand off for it to read as a room
 * at all. Between the two aspects it blends, on the same curve as the pitch.
 *
 * This used to work a distance out from a `framedWidth` — metres of room to
 * keep in frame, side to side — and clamp it between those two distances.
 * The clamp won at every stop on the ladder, at every size this game is
 * played at, so the width was dead and these two numbers were already
 * deciding the framing on their own. Now they say so. The one behaviour
 * that changes is at the two outdoor stops on a tablet or a desktop, which
 * the ladder cannot reach until there is a world up there to see.
 */
export function distanceForAspect(aspect: number, tuning: ZoomTuning = CAMERA_ZOOM.close): number {
  const { distancePortrait, distanceLandscape } = tuning;
  return distancePortrait + (distanceLandscape - distancePortrait) * aspectBlend(aspect);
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
const CEILING = CAMERA_LADDER.reduce((most, stop) => Math.max(most, stop.distancePortrait), 0);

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
  fovDegrees: number = CAMERA.fov,
): number {
  if (distance <= 0) return viewportHeightPx;
  const standing = CAMERA_READABILITY.characterHeight * Math.cos(pitchDegrees * DEG);
  const visible = 2 * distance * Math.tan((fovDegrees / 2) * DEG);
  return (viewportHeightPx * standing) / visible;
}

/**
 * How much of the screen's height the raccoon fills, from 0 to 1.
 *
 * The same arithmetic as `characterPixels` with the viewport divided back
 * out, which cancels: how big he is *as a share of the frame* depends only
 * on how far back the camera sits and how far down it looks, never on the
 * size of the window. That is why the founder's 15.5% was 15.5% on a phone
 * and on a desktop alike, and it is what makes a resting framing something
 * one number can be held to at every playing size at once.
 */
export function characterFraction(
  distance: number,
  pitchDegrees: number,
  fovDegrees: number = CAMERA.fov,
): number {
  return characterPixels(1, distance, pitchDegrees, fovDegrees);
}

/**
 * The furthest back the camera may ever sit on this screen and still leave a
 * readable raccoon in the frame. `characterPixels` rearranged for distance.
 */
export function readableDistance(
  viewportHeightPx: number,
  pitchDegrees: number,
  fovDegrees: number = CAMERA.fov,
): number {
  const standing = CAMERA_READABILITY.characterHeight * Math.cos(pitchDegrees * DEG);
  if (standing <= 0) return 0;
  const perPixel = 2 * Math.tan((fovDegrees / 2) * DEG) * CAMERA_READABILITY.minCharacterPx;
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
  outdoors: { readonly fov: number } | null = null,
): number {
  /*
   * Out of doors there are no flat walls to clear, and the street camera's
   * low pitch would turn that clearance into a ten-metre floor. The
   * buildings are handled by the rig's blockers instead.
   */
  const floor = outdoors === null ? clearDistance(pitchDegrees, focusY) : 0;
  const fov = outdoors?.fov ?? CAMERA.fov;
  const ceiling =
    viewportHeightPx === undefined
      ? CEILING
      : Math.min(CEILING, readableDistance(viewportHeightPx, pitchDegrees, fov));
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

/**
 * One frame of the follow: the aim moved toward where it is wanted, with its
 * own slack along the line to the lens and across it. `lensX, lensZ` is the
 * level unit direction from the aim to the lens. The two are apart because
 * they are seen apart: slack across is a room that holds still, slack in
 * depth is him growing and shrinking. Up and down there is none: slack there
 * would be him standing too high in the picture.
 */
export function followTo(
  look: Vector3,
  wanted: Vector3,
  lensX: number,
  lensZ: number,
  slackAcross: number,
  slackDepth: number,
  ease: number,
): void {
  const dx = wanted.x - look.x;
  const dy = wanted.y - look.y;
  const dz = wanted.z - look.z;
  const depth = dx * lensX + dz * lensZ;
  const sideX = dx - depth * lensX;
  const sideZ = dz - depth * lensZ;
  const falloff = CAMERA_FEEL.deadzoneFalloff;
  const across = followFraction(Math.hypot(sideX, sideZ), slackAcross, falloff) * ease;
  const along = followFraction(Math.abs(depth), slackDepth, falloff) * ease;
  look.x += sideX * across + depth * lensX * along;
  look.y += dy * ease;
  look.z += sideZ * across + depth * lensZ * along;
}

/** A value on its way somewhere, and how fast it is going, a second. */
export interface Turning {
  at: number;
  speed: number;
}

/**
 * One frame of a turn that starts and lands softly: a critically damped
 * spring, the short way round. `settleMs` is about how long it takes. Asked
 * for a new place part way, it goes there from the speed it has.
 */
export function turnTowards(turn: Turning, wanted: number, settleMs: number, dt: number): void {
  easeTo(turn, turn.at + ((((wanted - turn.at + 180) % 360) + 360) % 360) - 180, settleMs, dt);
}

/** The same spring for anything that is not an angle. */
export function easeTo(turn: Turning, wanted: number, settleMs: number, dt: number): void {
  if (dt <= 0) return;
  const gap = wanted - turn.at;
  /* A spring is within a twentieth of its place after 4.7 of its own periods. */
  const rate = 4.7 / (settleMs / 1000);
  const decay = Math.exp(-rate * dt);
  const push = (turn.speed - rate * gap) * dt;
  /* Written from the target's side: the gap left, and the speed, after `dt`. */
  const left = (push - gap) * decay;
  turn.speed = (turn.speed - rate * push) * decay;
  turn.at = turn.at + gap + left;
}
