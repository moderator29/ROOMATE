/**
 * Where the lens stands for a story shot, and where it looks.
 *
 * Pure maths, so it is tested on its own and the camera rig only has to ease
 * onto the answer. Conventions are the rig's (`scene/cameraFraming.ts`):
 * facing is radians with 0 along +Z, so forward is (sin, cos); a bearing in
 * degrees puts the lens at (sin, cos) of it from the point it looks at, and
 * the play camera sits behind the raccoon at its facing plus half a turn.
 */

import type { StoryShotDef } from '@roomate/content';

export interface ShotSubject {
  readonly x: number;
  /** The ground under the raccoon. */
  readonly y: number;
  readonly z: number;
  /** Radians, 0 along +Z: the way the raccoon faces. */
  readonly facing: number;
}

export interface ShotPose {
  readonly position: readonly [number, number, number];
  readonly look: readonly [number, number, number];
}

const DEG = Math.PI / 180;

/**
 * The way the shot points: towards where the story is going when it knows,
 * otherwise the way the raccoon faces. A walk shot that waited for the
 * raccoon to turn would start by looking at the wrong end of the street.
 */
export function shotHeading(
  subject: ShotSubject,
  toward: { readonly x: number; readonly z: number } | null,
): number {
  if (toward === null) return subject.facing;
  const dx = toward.x - subject.x;
  const dz = toward.z - subject.z;
  if (Math.hypot(dx, dz) < 0.01) return subject.facing;
  return Math.atan2(dx, dz);
}

export function shotPose(
  shot: StoryShotDef,
  subject: ShotSubject,
  toward: { readonly x: number; readonly z: number } | null = null,
): ShotPose {
  const heading = shotHeading(subject, toward);
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  const lookY = subject.y + shot.lookHeight;

  const yaw = heading + Math.PI + shot.sideDeg * DEG;
  const pitch = shot.pitchDeg * DEG;
  const across = Math.cos(pitch) * shot.distance;

  return {
    position: [
      subject.x + Math.sin(yaw) * across,
      lookY + Math.sin(pitch) * shot.distance,
      subject.z + Math.cos(yaw) * across,
    ],
    look: [subject.x + forwardX * shot.leadM, lookY, subject.z + forwardZ * shot.leadM],
  };
}
