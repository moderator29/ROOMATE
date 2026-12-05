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
import { CAMERA } from '@roomate/content';

const DEG = Math.PI / 180;

/** Where the camera sits for a given focus point and distance. */
export function cameraOffset(distance: number, plan = false): Vector3 {
  const pitch = (plan ? 89 : CAMERA.pitch) * DEG;
  const yaw = CAMERA.yaw * DEG;
  const horizontal = Math.cos(pitch) * distance;
  return new Vector3(
    Math.sin(yaw) * horizontal,
    Math.sin(pitch) * distance,
    Math.cos(yaw) * horizontal,
  );
}

/**
 * How far back the camera has to sit to keep `CAMERA.framedWidth` metres in
 * frame at this viewport, clamped so a very tall or very wide window still
 * looks like a room. A phone in portrait has little horizontal field, so it
 * pulls back; a wide desktop window comes in closer.
 */
export function distanceForAspect(aspect: number): number {
  const halfFov = (CAMERA.fov / 2) * DEG;
  const ideal = CAMERA.framedWidth / (2 * aspect * Math.tan(halfFov));
  return Math.min(Math.max(ideal, CAMERA.distanceNear), CAMERA.distanceMid);
}

interface CameraRigProps {
  /** The point on the floor the camera keeps centred. */
  readonly target: readonly [number, number, number];
  /** Overrides the distance worked out from the viewport. */
  readonly distance?: number | undefined;
  /** Dev only: look straight down, to check the plan against the data. */
  readonly plan?: boolean;
}

export function CameraRig({ target, distance, plan = false }: CameraRigProps): null {
  const { camera, size } = useThree();
  const look = useRef(new Vector3(target[0], target[1], target[2]));
  const desired = useRef(new Vector3());

  useFrame((_, delta) => {
    const framed = distance ?? distanceForAspect(size.width / size.height);
    // Frame-rate independent easing: the same smoothing time whether the
    // phone is managing 30 fps or 60.
    const ease = 1 - Math.exp((-delta * 1000) / CAMERA.smoothingMs);
    look.current.lerp(new Vector3(target[0], target[1], target[2]), ease);
    desired.current.copy(look.current).add(cameraOffset(framed, plan));
    camera.position.lerp(desired.current, ease);
    camera.lookAt(look.current);
  });

  return null;
}
