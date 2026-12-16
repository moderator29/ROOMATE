/**
 * Which clip a raccoon should be playing, from the speed he is really
 * covering ground at.
 *
 * Pulled out of the rig so it can be tested without a renderer: the dead
 * bands here are the difference between a walk that settles and a raccoon
 * who flickers between two clips several times a second, and that is worth a
 * test rather than an eye. The numbers themselves are tuning and live in
 * `packages/content` (CLAUDE.md §8).
 */

import { BODY_FEEL, MOVEMENT } from '@roomate/content';
import type { AnimHint, CharacterClip, StageClip } from '@roomate/content';

export type Gait = 'idle' | 'walk' | 'run';

/**
 * A clip the rig can play: the three locomotion gaits, plus the action poses
 * the interaction catalogue names in its `anim` field. The action names are
 * `AnimHint` exactly, so a hint is a clip name with no lookup table.
 */
export type Pose = Gait | AnimHint | StageClip;

/** The speed the walk-to-run line sits at, before its dead band. */
export const RUN_THRESHOLD = (MOVEMENT.walkSpeed + MOVEMENT.runSpeed) / 2;

/**
 * Which clip a given speed should be playing.
 *
 * The thresholds have a dead band round them, because a stick held near the
 * run tilt sits exactly on the boundary and the raccoon flickered between
 * walk and run several times a second. `from` is the gait already playing:
 * it takes a little more speed to break into a run than it does to keep one,
 * and a little less to keep walking than it took to set off.
 */
export function gaitForSpeed(speed: number, from: Gait = 'idle'): Gait {
  const stopping = from !== 'idle';
  if (speed < (stopping ? BODY_FEEL.gaitStop : BODY_FEEL.gaitStart)) return 'idle';
  const threshold =
    from === 'run'
      ? RUN_THRESHOLD - BODY_FEEL.runHysteresis
      : RUN_THRESHOLD + BODY_FEEL.runHysteresis;
  return speed > threshold ? 'run' : 'walk';
}

/**
 * The gait a pose counts as for hysteresis. An action pose is something you
 * do standing still, so it reads as an idle to `gaitForSpeed`.
 */
export function poseGait(pose: Pose | CharacterClip): Gait {
  return pose === 'walk' || pose === 'run' ? pose : 'idle';
}

/**
 * What the body plays before it has been measured (`normaliseCharacter`):
 * only its gait. The model is scaled to a raccoon's height from the pose it
 * stands in when it is measured, so a seated clip playing by then made the
 * body read short and come out scaled up and lifted back onto its feet. Every
 * rider on the train stood at his seat until this (found 16 December).
 */
export function poseBeforeMeasured<P extends Pose | CharacterClip>(
  measured: boolean,
  chosen: P,
  gait: Gait,
): P | Gait {
  return measured ? chosen : gait;
}
