/**
 * Sitting down and getting up (22 December).
 *
 * The founder's bar for every action is a beginning, a landing and a settle.
 * Sitting used to be a slide: his feet left the floor and he drifted up and
 * back onto the seat in half a second. A person looks over his shoulder,
 * steps round until the seat is behind him, reaches back, bends, drops the
 * last hand's width, sinks as the cushion gives, and only then leans back
 * and puts his paws in his lap. Getting up is the same beats backwards:
 * lean forward, push, stand.
 *
 * The clip is only the body above the hips. Where his hips are and where his
 * feet are planted come from the seat (`scene/seatStage.ts`), so nothing
 * here knows how high a seat is. The rig scrubs it by how far in he is: key
 * times are shares of `SIT_BEATS`.
 */

import type { AuthoredClipDef, KeyPose } from './keys.js';
import { SEATED } from './acting.js';
import { STAND, k } from './kit.js';

/** Where each beat of sitting down ends, as a share of the whole. */
export const SIT_BEATS = {
  /** Round, his back to the seat; the last foot is still coming down. */
  round: 0.31,
  /** Both feet down. */
  turned: 0.36,
  /** Bent, trunk forward, paws reaching back for the cushion. */
  crouched: 0.48,
  /** His backside meets the cushion. */
  down: 0.61,
  /** The cushion has given and come back. */
  sunk: 0.74,
  /** Leant back a touch too far. */
  over: 0.88,
  done: 1,
} as const;

/** When each foot is in the air on the way round, as shares of the whole (`scene/footPlant.ts`). */
export const SIT_STEPS = {
  first: [
    [0.01, 0.1],
    [0.19, 0.28],
  ],
  second: [
    [0.1, 0.19],
    [0.28, 0.36],
  ],
} as const;

/**
 * Where he looks on the way: back over his shoulder at the seat until
 * `until`, by this much to that side and down (radians), then up and ahead.
 */
export const SIT_LOOK = { until: 0.27, yaw: 0.75, pitch: 0.3, ahead: 0.72 } as const;

/** The seconds the keys are written across; the rig scrubs it, so this is only its length. */
export const SIT_IN_CLIP_SECONDS = 2;

const at = (share: number): number => share * SIT_IN_CLIP_SECONDS;

/** Both paws down and back at his sides, on their way to the cushion. */
const REACH_BACK: KeyPose = {
  lArm: { dir: [0.44, -0.66, -0.6] },
  lFore: { dir: [0.12, -0.96, -0.25] },
  rArm: { dir: [-0.44, -0.66, -0.6] },
  rFore: { dir: [-0.12, -0.96, -0.25] },
};

/** Paws pressed on the cushion beside him. */
const PRESSED: KeyPose = {
  lArm: { dir: [0.5, -0.82, -0.28] },
  lFore: { dir: [0.1, -0.97, 0.2] },
  rArm: { dir: [-0.5, -0.82, -0.28] },
  rFore: { dir: [-0.1, -0.97, 0.2] },
};

const SIT_IN: AuthoredClipDef = {
  free: true,
  seat: true,
  seconds: SIT_IN_CLIP_SECONDS,
  loop: false,
  keys: [
    k(0, STAND),
    /* The look at where he is going to sit is the rig's (`SIT_LOOK`): his eyes go first, then his head. */
    k(at(0.1), STAND, { head: { x: 2 }, spine: { x: 2, y: -6 } }),
    k(at(0.26), STAND, { head: { x: 2 }, spine: { x: 4, y: -6 } }),
    k(at(SIT_BEATS.turned), STAND, { head: { x: 0 }, spine: { x: 6, y: -3 } }),
    k(at(SIT_BEATS.crouched), STAND, REACH_BACK, {
      spine: { x: 24 },
      chest: { x: 6 },
      head: { x: -22 },
    }),
    k(at(SIT_BEATS.down), SEATED, PRESSED, {
      spine: { x: 16 },
      chest: { x: 4 },
      head: { x: -14 },
    }),
    /* The landing goes up through him: chest folds as the cushion gives, chin a little after it. */
    k(at(0.67), SEATED, PRESSED, { spine: { x: 19 }, chest: { x: 7 }, head: { x: -13 } }),
    k(at(SIT_BEATS.sunk), SEATED, PRESSED, { spine: { x: 5 }, chest: { x: 3 }, head: { x: -3 } }),
    /* Back he goes, paws coming in to his lap on the way, and the breath out. */
    k(at(SIT_BEATS.over), SEATED, { spine: { x: -8 }, chest: { x: -2 }, head: { x: 0, y: 5 } }),
    k(at(SIT_BEATS.done), SEATED),
  ],
};

export const SIT_CLIP_NAMES = ['seat-in'] as const;
export type SitClip = (typeof SIT_CLIP_NAMES)[number];

export const SIT_CLIP_DEFS: Readonly<Record<SitClip, AuthoredClipDef>> = { 'seat-in': SIT_IN };
