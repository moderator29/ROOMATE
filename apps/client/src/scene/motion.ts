/**
 * What a raccoon's rig reads each frame (`CharacterRig.tsx`), on its own so
 * plain code (a duet, a script, a tool) can drive one without the renderer.
 */

import {
  CAMERA_READABILITY,
  LOOK_AT,
  type AnimHint,
  type CharacterClip,
  type Expression,
  type HandTool,
} from '@roomate/content';
import type { Gesture, RestFrame } from '@roomate/sim';
import type { Vector3 } from 'three';
import type { Led } from './handheld/ledPaws.ts';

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
   * Shown walking without going anywhere (a stage, a clip sheet): the floor
   * passes under him at `speed` like a belt. Unset everywhere he really moves,
   * where his legs follow the ground he covers and stop when a wall stops him.
   */
  onTheSpot?: boolean;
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
   * He is in a seat that is no piece of a room: a cabin's, a carriage's, a
   * plane's sill, or a stage with nothing on it. Whoever says so draws the
   * seat round him. Without it, a sit with no `rest` is drawn standing
   * (`poseGuard.ts`).
   */
  aboard?: boolean;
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
  /**
   * What a pick-up closes the paw on (`PICKED_UP`): the post, a mug, a sock.
   * The tools a chore clip holds are the clip's own (`CLIP_TOOLS`).
   */
  held?: HandTool | null;
  /** What stayed in his paw when the pick-up was over (`TAKEN_ALONG`): he walks about with it. */
  inHand?: HandTool | null;
  /** Sauce round the mouth, 0 to 1: evidence the face cannot hide. */
  sauce?: number;
  /**
   * How loud his voice is this frame, 0 to 1: the mouth flaps to it
   * (`scene/face/lipFlap.ts` reads it off a voice take or the babble).
   * Unset or 0 is a closed mouth, as the expression has it.
   */
  talk?: number;
  /**
   * A point to look at, in metres in the world: whoever is speaking, the
   * thing that just happened. `y` is the height of what he looks at (a
   * raccoon's eyes are at `LOOK_HEIGHT_M`). Eyes lead, then the head and
   * neck (`LOOK_AT`). Null to look round as he pleases.
   */
  lookAt?: { readonly x: number; readonly y: number; readonly z: number } | null;
  /** Counts punchlines: each rise bursts the face (`FACE_FEEL.burst`). */
  burst?: number;
  /**
   * How high he is drawn standing, metres: the ground under him, eased over
   * kerbs. The rig writes it; the camera, a name tag and a shadow read it.
   */
  stand?: number;
  /** Counts things noticed: each rise pricks his ears (`acting/notices.ts`). */
  prick?: number;
  /** Counts nods: each rise nods the head once (`NOD`). */
  nod?: number;
  /**
   * Where the paws close, left then right, in the world: a steering wheel's
   * rim. Drawn over the clip (`pawGrip.ts`). Null or unset leaves the paws
   * to the clip.
   */
  grip?: readonly [Vector3, Vector3] | null;
  /** How much his arms may give to get there: 1.5 is half as long again. Unset, not at all. */
  gripStretch?: number;
  /**
   * What each paw is doing for a player leading it live: a knife's edge
   * brought down here, a spoon taken round there, a paw keeping a carrot
   * still (`handheld/ledPaws.ts`). Null or unset leaves the paws alone.
   */
  led?: Led | null;
}

/** Where a raccoon's eyes are above his feet, metres: aim `lookAt` here to meet them. */
export const LOOK_HEIGHT_M = CAMERA_READABILITY.characterHeight * LOOK_AT.eyeShareOfHeight;

export type MotionRef = { readonly current: Motion };
