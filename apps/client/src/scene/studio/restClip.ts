/**
 * Which second of a rest clip the rig should be showing.
 *
 * The generated `sit` is the whole action rather than a pose you can hold:
 * ten and a half seconds of a raccoon lowering himself, folding forward and
 * coming back up. Played end to end under a card that says "Sit Down" it
 * spends most of its time with the body pitched far enough forward to read
 * as lying across the sofa. `REST.sitHold` names the span where he is
 * sitting up, and this walks that span round and round.
 *
 * Pure, so it is tested without a renderer: the rig hands it how long the
 * pose has been held and gets back a time to put on the action.
 */

import { REST } from '@roomate/content';
import type { Pose } from '../CharacterRig.tsx';

/** A span of a clip: where it starts, and how much of it to play. */
export interface ClipHold {
  readonly from: number;
  readonly seconds: number;
}

/**
 * The span to loop for this pose, or undefined when the clip is played
 * whole. Only `sit` is held, because only `sit` has been measured: `lie` is
 * a 1.7 s clip and nobody has yet read what it does to the body, so it
 * keeps playing as it always did until somebody does.
 */
export function holdFor(pose: Pose): ClipHold | undefined {
  return pose === 'sit' ? REST.sitHold : undefined;
}

/**
 * The time to put on the action, given how long the pose has been held.
 *
 * Wrapped into the clip, so a span that runs past the end carries on from
 * the start rather than clamping on the last frame.
 */
export function holdTime(held: number, hold: ClipHold, duration: number): number {
  if (duration <= 0 || hold.seconds <= 0) return 0;
  const into = ((held % hold.seconds) + hold.seconds) % hold.seconds;
  return (((hold.from + into) % duration) + duration) % duration;
}
