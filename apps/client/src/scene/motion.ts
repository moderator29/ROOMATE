/**
 * What a raccoon's rig reads each frame (`CharacterRig.tsx`), on its own so
 * plain code (a duet, a script, a tool) can drive one without the renderer.
 */

import type { AnimHint, CharacterClip, Expression } from '@roomate/content';
import type { Gesture, RestFrame } from '@roomate/sim';

/** What the rig reads each frame. Driven players update this without rendering. */
export interface Motion {
  /** Metres. */
  x: number;
  z: number;
  /** Radians, 0 is +Z, as the sim reports it. */
  facing: number;
  /** Metres a second. */
  speed: number;
  /**
   * The action this character is in the middle of, or null when they are
   * only standing or moving. Standing still with an action plays that clip
   * instead of the idle; moving always wins, so walking away from a chore
   * looks like walking away rather than scrubbing across the floor.
   */
  action: AnimHint | null;
  /**
   * The cushion, mattress or stool this raccoon is settling onto, or null
   * when it is on its feet.
   *
   * `interactAt` says where a raccoon *stands* to use a thing, which is the
   * floor beside it; this says where it ends up when the thing is one you
   * get on. The rig walks to the standing point as it always did and then
   * eases from there onto the anchor over `REST.settleSeconds`, so sitting
   * down is a movement and not a jump onto the furniture.
   */
  rest?: RestFrame | null;
  /**
   * A small idle motion chosen by the simulation — a look round, a scratch,
   * a yawn. Drawn here, over whatever clip is playing, for as long as it
   * lasts.
   */
  gesture?: Gesture | null;
  /**
   * What the face says (`EXPRESSIONS` in `packages/content/src/face`). The
   * rig eases to it and keeps blinking and glancing underneath. Unset or
   * null is the raccoon's own neutral face, or the face the playing clip
   * wears (`CLIP_FACES`).
   */
  expression?: Expression | null;
  /**
   * A performance clip by name (`AUTHORED_CLIPS` or `LIFE_CLIPS`), played
   * while standing still in place of the idle or the action. Moving always
   * wins, as it does for `action`. Null for none.
   */
  clip?: CharacterClip | null;
  /** Played in place of `clip` when the model has no such clip. Null for none. */
  clipFallback?: CharacterClip | null;
  /** Sauce round the mouth, 0 to 1: evidence the face cannot hide. */
  sauce?: number;
}

export type MotionRef = { readonly current: Motion };
