/**
 * The fixed three-quarter camera from BUILD_SPEC "Player controller, camera
 * and input", matching the references: well above head height, looking down
 * at the flat from one corner so the near walls fall away and the room reads
 * at a glance.
 *
 * The angle never changes. Only the point it looks at and how far back it
 * sits do, and both ease rather than snap. Four things move the distance:
 * the viewport, the close/wide toggle, the player's own pinch or wheel, and
 * a small push-in while a chore runs. They multiply, and the result is held
 * above the flat's walls so the lens never ends up inside one.
 */

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import {
  CAMERA,
  CAMERA_FEEL,
  CAMERA_ZOOM,
  type CameraZoom,
  type ZoomTuning,
} from '@roomate/content';
import { useZoomGesture } from '../input/useZoomGesture.ts';
import { useGameStore } from '../game/store.ts';
import { perfStats } from '../perf/stats.ts';
import { useProfile } from '../state/profile.ts';

const DEG = Math.PI / 180;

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

/** Where the camera sits for a given focus point and distance. */
export function pitchForAspect(aspect: number): number {
  const { portraitAspect, landscapeAspect, pitchPortrait, pitchLandscape } = CAMERA;
  const t = (aspect - portraitAspect) / (landscapeAspect - portraitAspect);
  const clamped = Math.min(Math.max(t, 0), 1);
  return pitchPortrait + (pitchLandscape - pitchPortrait) * clamped;
}

export function cameraOffset(distance: number, pitchDegrees: number): Vector3 {
  const pitch = pitchDegrees * DEG;
  const yaw = CAMERA.yaw * DEG;
  const horizontal = Math.cos(pitch) * distance;
  return new Vector3(
    Math.sin(yaw) * horizontal,
    Math.sin(pitch) * distance,
    Math.cos(yaw) * horizontal,
  );
}

/**
 * How far back the camera has to sit to keep a zoom's framed width in frame at
 * this viewport, clamped so a very tall or very wide window still looks like a
 * room. A phone in portrait has little horizontal field, so it pulls back; a
 * wide desktop window comes in closer.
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

/** Holds a distance inside the zoom bounds and above the flat's walls. */
export function clampDistance(distance: number, pitchDegrees: number, focusY: number): number {
  const floor = clearDistance(pitchDegrees, focusY);
  const ceiling = CAMERA_ZOOM.wide.distanceMid * CAMERA_FEEL.zoomScaleMax;
  return Math.min(Math.max(distance, floor), ceiling);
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

interface CameraRigProps {
  /** The point on the floor the camera keeps centred. */
  readonly target: readonly [number, number, number];
  /** A moving target read every frame; wins over `target` when given. */
  readonly targetRef?: { readonly current: readonly [number, number, number] } | undefined;
  /** Overrides the distance worked out from the viewport. */
  readonly distance?: number | undefined;
  /**
   * Close for playing, wide for reading the whole flat. Changing it eases the
   * camera out or in over `CAMERA.zoomEaseMs`; it never cuts.
   */
  readonly zoom?: CameraZoom;
  /** Dev only: look straight down, to check the plan against the data. */
  readonly plan?: boolean;
}

export function CameraRig({
  target,
  targetRef,
  distance,
  zoom = 'close',
  plan = false,
}: CameraRigProps): null {
  const { camera, size, gl } = useThree();
  const look = useRef(new Vector3(target[0], target[1], target[2]));
  const desired = useRef(new Vector3());
  const wantedPoint = useRef(new Vector3());
  /**
   * The distance actually in use. It chases the zoom's target rather than
   * jumping to it, so switching between the dollhouse and the close view
   * reads as the camera pulling back rather than as a cut.
   */
  const eased = useRef<number | null>(null);
  /** The pinch and wheel multiplier, and the eased value the camera uses. */
  const gesture = useZoomGesture(gl.domElement, !plan);
  const easedGesture = useRef(1);
  /** The push-in while a chore runs, eased in and out. */
  const easedPush = useRef(1);

  const reducedMotion = useProfile((s) => s.settings.reducedMotion);
  // One re-render when a chore starts and one when it ends, not one a tick.
  const interacting = useGameStore((s) => s.action !== null);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const wanted = distance ?? distanceForAspect(aspect, CAMERA_ZOOM[zoom]);
    if (eased.current === null) eased.current = wanted;
    const zoomEase = 1 - Math.exp((-delta * 1000) / CAMERA.zoomEaseMs);
    eased.current += (wanted - eased.current) * zoomEase;

    // The player's own zoom, then the chore push-in, both eased so neither
    // arrives as a jump. A `distance` override and the plan view are
    // screenshot tools: they stay exactly where the caller put them.
    const manual = distance !== undefined || plan;
    const gestureEase = 1 - Math.exp((-delta * 1000) / CAMERA_FEEL.zoomGestureEaseMs);
    easedGesture.current += ((manual ? 1 : gesture.current) - easedGesture.current) * gestureEase;
    const pushWanted = interacting && !reducedMotion && !manual ? CAMERA_FEEL.interactionPush : 1;
    const pushEase = 1 - Math.exp((-delta * 1000) / CAMERA_FEEL.interactionPushMs);
    easedPush.current += (pushWanted - easedPush.current) * pushEase;

    const pitch = plan ? 89 : pitchForAspect(aspect);
    const t = targetRef?.current ?? target;
    const framed = manual
      ? eased.current
      : clampDistance(eased.current * easedGesture.current * easedPush.current, pitch, t[1]);
    // The debug read-out and the camera spec both read this.
    perfStats.cameraDistance = framed;

    // Frame-rate independent easing: the same smoothing time whether the
    // phone is managing 30 fps or 60.
    const ease = 1 - Math.exp((-delta * 1000) / CAMERA.smoothingMs);
    wantedPoint.current.set(t[0], t[1], t[2]);
    // A soft deadzone: small steps do not shove the room about, a real walk
    // takes the camera with it. The dev tools aim at a fixed point, so they
    // skip the slack and go straight there.
    const slack = manual
      ? 1
      : followFraction(
          wantedPoint.current.distanceTo(look.current),
          CAMERA_FEEL.deadzone,
          CAMERA_FEEL.deadzoneFalloff,
        );
    look.current.lerp(wantedPoint.current, ease * slack);
    desired.current.copy(look.current).add(cameraOffset(framed, pitch));
    camera.position.lerp(desired.current, ease);
    camera.lookAt(look.current);
  });

  return null;
}
