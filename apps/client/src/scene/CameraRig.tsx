/**
 * The fixed three-quarter camera from BUILD_SPEC "Player controller, camera
 * and input", matching the references: well above head height, looking down
 * at the flat from one corner so the near walls fall away and the room reads
 * at a glance.
 *
 * The angle never changes. Only the point it looks at and how far back it
 * sits do, and both ease rather than snap.
 */

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { CAMERA, CAMERA_ZOOM, type CameraZoom, type ZoomTuning } from '@roomate/content';

const DEG = Math.PI / 180;

/**
 * How far above the horizon the camera sits, in degrees.
 *
 * Reference 04 looks into the room from a little above standing height: you
 * read the wall panelling as wall, the floor is foreshortened, and a raccoon
 * standing on it is a character rather than a shape seen from above. The
 * values in `packages/content` are five to six degrees higher than that and
 * the flat was reading closer to a plan view, which is the one real gap
 * between what we draw and what the reference shows.
 *
 * These belong in `packages/content` beside the rest of `CAMERA`; that
 * package belongs to another agent this pass, so the two angles are named
 * here and flagged in the report. Everything else — field of view, yaw, the
 * blend between the two — still comes from content.
 */
export const PITCH = {
  landscape: 27,
  portrait: 36,
} as const;

/** Where the camera sits for a given focus point and distance. */
export function pitchForAspect(aspect: number): number {
  const { portraitAspect, landscapeAspect } = CAMERA;
  const t = (aspect - portraitAspect) / (landscapeAspect - portraitAspect);
  const clamped = Math.min(Math.max(t, 0), 1);
  return PITCH.portrait + (PITCH.landscape - PITCH.portrait) * clamped;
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
  const { camera, size } = useThree();
  const look = useRef(new Vector3(target[0], target[1], target[2]));
  const desired = useRef(new Vector3());
  /**
   * The distance actually in use. It chases the zoom's target rather than
   * jumping to it, so switching between the dollhouse and the close view
   * reads as the camera pulling back rather than as a cut.
   */
  const eased = useRef<number | null>(null);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const wanted = distance ?? distanceForAspect(aspect, CAMERA_ZOOM[zoom]);
    if (eased.current === null) eased.current = wanted;
    const zoomEase = 1 - Math.exp((-delta * 1000) / CAMERA.zoomEaseMs);
    eased.current += (wanted - eased.current) * zoomEase;
    const framed = eased.current;
    const pitch = plan ? 89 : pitchForAspect(aspect);
    // Frame-rate independent easing: the same smoothing time whether the
    // phone is managing 30 fps or 60.
    const ease = 1 - Math.exp((-delta * 1000) / CAMERA.smoothingMs);
    const t = targetRef?.current ?? target;
    look.current.lerp(new Vector3(t[0], t[1], t[2]), ease);
    desired.current.copy(look.current).add(cameraOffset(framed, pitch));
    camera.position.lerp(desired.current, ease);
    camera.lookAt(look.current);
  });

  return null;
}
