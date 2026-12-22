/**
 * Who is driving the raccoon this frame, decided in one place.
 *
 * Four things may move him: the player's own controls, a walk to something
 * the player asked to use, a journey's walk along a street, and nothing at
 * all while a scene holds him. They used to be told apart by the order of
 * a run of `if`s; this names the answer, so the game, a test and a person
 * reading the debug read-out all see the same one.
 *
 * The rule: a hold beats everything; the player's own push beats any walk
 * the game is making for him, and ends it; a walk the game makes runs only
 * while its owner still offers it.
 */

import type { MoveInput } from '@roomate/sim';

export type Driver =
  /** Standing: nothing is asking him to move. */
  | 'nobody'
  /** The stick, the keys or a gamepad. */
  | 'player'
  /** Walking to something the player chose to use. */
  | 'approach'
  /** Walking a journey the player started. */
  | 'story'
  /** A scene, a bed or a lift has him: no input moves him. */
  | 'held';

export interface DriveQuestion {
  /** The player's own intent, already in world space. */
  readonly own: MoveInput;
  /** True while a scene, a bed, a lift or a crossing holds him still. */
  readonly held: boolean;
  /** The walk to a chosen thing, if one is under way. */
  readonly approach: MoveInput | null;
  /** The journey's walk, if one is under way. */
  readonly story: MoveInput | null;
  /** A push this hard or harder drops the approach. */
  readonly cancelTilt: number;
}

export interface DriveAnswer {
  readonly input: MoveInput;
  readonly driver: Driver;
  /** True when the player's push has just overruled the approach, which must now be dropped. */
  readonly dropApproach: boolean;
}

const STILL: MoveInput = { x: 0, z: 0, run: false };

export function resolveDrive(q: DriveQuestion): DriveAnswer {
  if (q.held) return { input: STILL, driver: 'held', dropApproach: false };
  const push = Math.hypot(q.own.x, q.own.z);
  if (q.approach !== null) {
    if (push >= q.cancelTilt) return { input: q.own, driver: 'player', dropApproach: true };
    return { input: q.approach, driver: 'approach', dropApproach: false };
  }
  if (push > 0) return { input: q.own, driver: 'player', dropApproach: false };
  if (q.story !== null) return { input: q.story, driver: 'story', dropApproach: false };
  return { input: STILL, driver: 'nobody', dropApproach: false };
}

/** Which of the player's controls the intent came from. */
export type InputDevice = 'none' | 'stick' | 'gamepad' | 'keys';

/**
 * The answer as it stands, for the debug read-out and the tests. A plain
 * record written once a frame, like the other read-outs.
 */
export const driveNow: { driver: Driver; device: InputDevice } = {
  driver: 'nobody',
  device: 'none',
};
