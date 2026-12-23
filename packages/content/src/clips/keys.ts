/**
 * The authored clips, as key poses.
 *
 * Every raccoon shares one rig layout (the generator's mixamo skeleton), so
 * a clip is written once against named body parts and built onto each
 * model's own bones when it loads (`apps/client/src/scene/clips/`). Nothing
 * here is downloaded: it is a few kilobytes of numbers.
 *
 * **How a pose reads.** Angles are degrees, in the raccoon's own frame as
 * he stands in his approved T-pose: +x is his left, +y up, +z the way he
 * faces. Each part turns on top of the part it hangs from, like a puppet:
 *
 * - spine, chest, neck, head: `x` bends forward, `y` turns to his left,
 *   `z` leans to his right;
 * - left arm: `z` negative lowers it from the T, then `x` negative raises it
 *   forward; the right arm is the mirror (`z` positive);
 * - forearms: `y` bends the elbow forward (negative on the left);
 * - thighs: `x` negative lifts the knee forward; shins: `x` positive bends
 *   the knee; feet: `x` positive points the toes.
 *
 * A part can instead be aimed: `dir` is where it points in his frame,
 * whatever its parent does, which is how a paw is put on a hip or a face.
 * `at` moves the hips, as a fraction of his height.
 *
 * Keys are joined by a smooth curve through them, not eased to a stop at
 * each one, and the parts further from the spine follow a beat behind it
 * (`CLIP_FOLLOW`), so the motion has weight and overlap rather than poses
 * snapping in turn.
 */

import type { AuthoredClip } from './authored.js';
import type { Expression } from '../face/expressions.js';
import {
  ARMS_UP_V,
  L_BEHIND_BACK,
  L_HAND_ON_BELLY,
  L_HAND_ON_HIP,
  L_HUG_SELF,
  R_FACEPALM,
  R_HAND_ON_HIP,
  R_PHONE_AT_EAR,
  SIT_LEGS,
  STAND,
  k,
  mirrorClip,
  mirrorPose,
} from './kit.js';
import { ACTING_CLIP_DEFS, ACTING_CLIP_FACES } from './acting.js';
import { CHORE_CLIP_DEFS, CHORE_CLIP_FACES } from './chores.js';
import { TRAVEL_CLIP_DEFS, TRAVEL_CLIP_FACES } from './travel.js';
import { BED_CLIP_DEFS, BED_CLIP_FACES } from './bed.js';
import { SIT_CLIP_DEFS } from './sit.js';
import { STAND_CLIP_DEFS } from './standing.js';
import { EVERYDAY_CLIP_DEFS, EVERYDAY_CLIP_FACES } from '../handheld/clips.js';

export {
  AT_UNIT_M,
  CAN_AT_LIPS_TILT,
  HIP_AHEAD_OF_MIDDLE_M,
  LIPS_AHEAD_M,
  MOUTH_UNDER_NOSE_M,
  SEAT_CUSHION_M,
  SEAT_HIP_M,
  SEATED_HIP_AHEAD_M,
  STAND,
  STAND_HIP_M,
  mirrorPose,
  withPose,
} from './kit.js';

export const BODY_PARTS = [
  'hips',
  'spine',
  'chest',
  'upperChest',
  'neck',
  'head',
  'lShoulder',
  'lArm',
  'lFore',
  'lHand',
  'rShoulder',
  'rArm',
  'rFore',
  'rHand',
  'lThigh',
  'lShin',
  'lFoot',
  'rThigh',
  'rShin',
  'rFoot',
] as const;

export type BodyPart = (typeof BODY_PARTS)[number];

export type PartTurn =
  | { readonly x?: number; readonly y?: number; readonly z?: number }
  | { readonly dir: readonly [number, number, number] };

export type KeyPose = Partial<Record<BodyPart, PartTurn>> & {
  /** Hips moved by this, in fractions of his height: across, up, forward. */
  readonly at?: readonly [number, number, number];
  /**
   * How far his right (or left) paw is carried to his own mouth, nought to
   * one, over what the arm turns give: a can's rim to his lips. Every
   * body's mouth is somewhere else (a big head puts it a hand higher and
   * further out), so the arm is fitted to each body as the clip is built,
   * as far as his arm reaches.
   */
  readonly rPawToMouth?: number;
  readonly lPawToMouth?: number;
};

export interface ClipKey {
  readonly t: number;
  readonly pose: KeyPose;
}

export interface AuthoredClipDef {
  readonly seconds: number;
  /** Loops, or plays once and holds its last frame. */
  readonly loop: boolean;
  readonly keys: readonly ClipKey[];
  /** A tremble baked over the keys: degrees, on the spine, head and arms. */
  readonly shiver?: number;
  /** Breath baked over the keys: degrees on the chest, and seconds a breath. */
  readonly breath?: { readonly degrees: number; readonly seconds: number };
  /** Plays while walking too, paced by speed, instead of giving way to the walk. */
  readonly moving?: boolean;
  /** The walking pace a moving clip is keyed for, as a share of the walk (`CLIP_PACE`). */
  readonly paceShareOfWalk?: number;
  /**
   * Leaves the hips where the keys put them. Every other clip is grounded as
   * it is built: the hips are carried down or up so the lowest foot stays on
   * the floor, whatever the knees are doing.
   */
  readonly free?: boolean;
  /**
   * Sat on a seat (a `free` clip). The keys are written on the reference
   * body (`STAND_HIP_M`), and every other body is fitted to the same seat
   * as the clip is built: his hips go to the height the keys give, over his
   * own middle, and each shin swings forward until its sole is on the
   * floor. Without it a long-legged raccoon kept the reference body's drop
   * and sat a hand's width over the cushion (found on the plane, 16 December).
   */
  readonly seat?: boolean;
  /**
   * What `rPawToMouth` carries to his lips, for a thing that is not a can
   * (`handheld/`): the point of it that meets them and the way it runs
   * from the paw to that point, both in the right paw's own frame in
   * metres (the left is the mirror), and how that line lies at his lips,
   * in his frame. Left out, it is a can's rim (`CAN_AT_LIPS_TILT`).
   */
  readonly toMouth?: {
    readonly point: readonly [number, number, number];
    readonly axis: readonly [number, number, number];
    readonly tilt: readonly [number, number, number];
  };
}

/** Seconds each part trails the hips by: the overlap that gives a pose weight. */
export const CLIP_FOLLOW: Readonly<Record<BodyPart, number>> = {
  hips: 0,
  spine: 0.015,
  chest: 0.03,
  upperChest: 0.045,
  neck: 0.06,
  head: 0.08,
  lShoulder: 0.045,
  lArm: 0.06,
  lFore: 0.09,
  lHand: 0.12,
  rShoulder: 0.045,
  rArm: 0.06,
  rFore: 0.09,
  rHand: 0.12,
  lThigh: 0,
  lShin: 0.02,
  lFoot: 0.04,
  rThigh: 0,
  rShin: 0.02,
  rFoot: 0.04,
};

/*
 * A high five with the right paw. Paws meet straight ahead at the height of
 * his chin, so a partner high-fiving back with the left (`high-five-left`)
 * meets it on the same side, with no arm across either face.
 */
const HIGH_FIVE: AuthoredClipDef = {
  seconds: 2.2,
  loop: false,
  keys: [
    k(0, STAND),
    k(0.35, STAND, {
      spine: { x: -6, y: 10 },
      rArm: { dir: [-0.35, 0.8, 0.48] },
      rFore: { dir: [-0.1, 0.95, 0.3] },
      rHand: { x: -25 },
      head: { x: -10 },
      at: [0, -0.015, 0],
    }),
    k(0.58, STAND, {
      spine: { x: 8, y: -10 },
      rArm: { dir: [-0.06, 0.5, 0.86] },
      rFore: { dir: [-0.02, 0.55, 0.83] },
      rHand: { x: -10 },
      head: { x: -6 },
      at: [0, 0.01, 0.015],
    }),
    k(0.75, STAND, {
      spine: { x: 10, y: -14 },
      rArm: { dir: [0.0, 0.36, 0.93] },
      rFore: { dir: [0.03, 0.44, 0.9] },
      head: { x: -2 },
      at: [0, 0, 0.02],
    }),
    k(1.3, STAND, { rArm: { z: 60, x: -20 }, rFore: { y: 60 }, lArm: { z: -64, x: -10 } }),
    k(2.2, STAND),
  ],
};

export const AUTHORED_CLIP_DEFS: Readonly<Record<AuthoredClip, AuthoredClipDef>> = {
  /* ---- Rest. Built to lie back in the bed staging: on his back, a paw on his belly, the
   * other arm flung out with its paw open beside his head: his arms are shorter
   * than his head is wide, so up past his ear it went through it. */
  'sleep-bed': {
    free: true,
    seconds: 4.4,
    loop: true,
    breath: { degrees: 3, seconds: 4.4 },
    keys: [
      k(0, STAND, L_HAND_ON_BELLY, {
        rArm: { dir: [-0.97, -0.22, 0.05] },
        rFore: { dir: [-0.72, 0.68, 0.12] },
        head: { x: 6, z: -14, y: 14 },
        neck: { z: -5 },
        lThigh: { x: -22, z: 14 },
        lShin: { x: 38 },
        lFoot: { x: 20 },
        rFoot: { x: 24 },
      }),
      k(2.2, STAND, L_HAND_ON_BELLY, {
        rArm: { dir: [-0.97, -0.22, 0.05] },
        rFore: { dir: [-0.72, 0.68, 0.12] },
        head: { x: 9, z: -16, y: 16 },
        neck: { z: -5 },
        lThigh: { x: -22, z: 14 },
        lShin: { x: 38 },
        lFoot: { x: 20 },
        rFoot: { x: 24 },
      }),
      k(4.4, STAND, L_HAND_ON_BELLY, {
        rArm: { dir: [-0.97, -0.22, 0.05] },
        rFore: { dir: [-0.72, 0.68, 0.12] },
        head: { x: 6, z: -14, y: 14 },
        neck: { z: -5 },
        lThigh: { x: -22, z: 14 },
        lShin: { x: 38 },
        lFoot: { x: 20 },
        rFoot: { x: 24 },
      }),
    ],
  },
  /* Slumped on the cushions, head lolled, one paw off the edge. */
  'sleep-sofa': {
    free: true,
    seconds: 4.4,
    loop: true,
    breath: { degrees: 3.5, seconds: 4.4 },
    keys: [
      k(0, STAND, SIT_LEGS, {
        at: [0, -0.2, -0.04],
        spine: { x: -16 },
        chest: { x: -6 },
        neck: { x: 10, z: 10 },
        head: { x: 16, z: 22 },
        lArm: { dir: [0.45, -0.72, 0.52] },
        lFore: { dir: [0.1, -0.3, 0.95] },
        rArm: { dir: [-0.55, -0.83, 0.05] },
        rFore: { dir: [-0.2, -0.95, 0.2] },
      }),
      k(2.2, STAND, SIT_LEGS, {
        at: [0, -0.2, -0.04],
        spine: { x: -16 },
        chest: { x: -6 },
        neck: { x: 12, z: 10 },
        head: { x: 20, z: 25 },
        lArm: { dir: [0.45, -0.72, 0.52] },
        lFore: { dir: [0.1, -0.3, 0.95] },
        rArm: { dir: [-0.55, -0.83, 0.05] },
        rFore: { dir: [-0.2, -0.95, 0.2] },
      }),
      k(4.4, STAND, SIT_LEGS, {
        at: [0, -0.2, -0.04],
        spine: { x: -16 },
        chest: { x: -6 },
        neck: { x: 10, z: 10 },
        head: { x: 16, z: 22 },
        lArm: { dir: [0.45, -0.72, 0.52] },
        lFore: { dir: [0.1, -0.3, 0.95] },
        rArm: { dir: [-0.55, -0.83, 0.05] },
        rFore: { dir: [-0.2, -0.95, 0.2] },
      }),
    ],
  },

  /* ---- Rows. Both arms working, leaning in, the head jutting. */
  argue: {
    seconds: 2.4,
    loop: true,
    keys: [
      k(0, STAND, {
        spine: { x: 8 },
        head: { x: -8 },
        rArm: { z: 42, x: -55 },
        rFore: { y: 78 },
        lArm: { z: -62, x: -18 },
        lFore: { y: -58 },
      }),
      k(0.45, STAND, {
        spine: { x: 13, y: 8 },
        head: { x: -12, y: -6 },
        rArm: { z: 52, x: -82 },
        rFore: { y: 18 },
        lArm: { z: -66, x: -10 },
        lFore: { y: -40 },
      }),
      k(0.95, STAND, {
        spine: { x: 10, y: -8 },
        head: { x: -6, y: 8 },
        lArm: { z: -44, x: -72 },
        lFore: { y: -22 },
        rArm: { z: 64, x: -20 },
        rFore: { y: 70 },
      }),
      k(1.5, STAND, {
        spine: { x: 2 },
        chest: { x: -6 },
        head: { x: -14, z: 6 },
        lArm: { z: -24, x: -32 },
        rArm: { z: 24, x: -32 },
        lFore: { y: -64 },
        rFore: { y: 64 },
        at: [0, 0.008, 0],
      }),
      k(2.0, STAND, {
        spine: { x: 6 },
        head: { x: -4 },
        rArm: { z: 50, x: -50 },
        rFore: { y: 70 },
        lArm: { z: -62, x: -16 },
        lFore: { y: -50 },
      }),
      k(2.4, STAND, {
        spine: { x: 8 },
        head: { x: -8 },
        rArm: { z: 42, x: -55 },
        rFore: { y: 78 },
        lArm: { z: -62, x: -18 },
        lFore: { y: -58 },
      }),
    ],
  },
  /* A paw on the hip and a finger jabbing at the other one. */
  'argue-point': {
    seconds: 1.6,
    loop: true,
    keys: [
      k(0, STAND, L_HAND_ON_HIP, {
        spine: { x: 8, y: 6 },
        head: { x: -8, y: -4 },
        rArm: { z: 74, x: -82 },
        rFore: { y: 8 },
        rHand: { z: 10 },
      }),
      k(0.3, STAND, L_HAND_ON_HIP, {
        spine: { x: 14, y: 8 },
        head: { x: -12, y: -6 },
        rArm: { z: 72, x: -90 },
        rFore: { y: 0 },
        at: [0, 0, 0.012],
      }),
      k(0.7, STAND, L_HAND_ON_HIP, {
        spine: { x: 7, y: 6 },
        head: { x: -6, y: -3, z: 5 },
        rArm: { z: 74, x: -72 },
        rFore: { y: 22 },
      }),
      k(1.0, STAND, L_HAND_ON_HIP, {
        spine: { x: 14, y: 8 },
        head: { x: -12, y: -6 },
        rArm: { z: 72, x: -90 },
        rFore: { y: 0 },
        at: [0, 0, 0.012],
      }),
      k(1.6, STAND, L_HAND_ON_HIP, {
        spine: { x: 8, y: 6 },
        head: { x: -8, y: -4 },
        rArm: { z: 74, x: -82 },
        rFore: { y: 8 },
        rHand: { z: 10 },
      }),
    ],
  },
  'hands-hips': {
    seconds: 3.2,
    loop: true,
    keys: [
      k(0, STAND, L_HAND_ON_HIP, R_HAND_ON_HIP, {
        spine: { x: -4 },
        chest: { x: -5 },
        head: { x: -6, z: -6 },
      }),
      k(0.8, STAND, L_HAND_ON_HIP, R_HAND_ON_HIP, {
        spine: { x: -4, z: 3 },
        chest: { x: -5 },
        head: { x: -6, z: -4, y: 10 },
        at: [0.01, 0, 0],
        rFoot: { x: -14 },
      }),
      k(1.6, STAND, L_HAND_ON_HIP, R_HAND_ON_HIP, {
        spine: { x: -4 },
        chest: { x: -5 },
        head: { x: -6, z: -6, y: -10 },
        rFoot: { x: 0 },
      }),
      k(2.4, STAND, L_HAND_ON_HIP, R_HAND_ON_HIP, {
        spine: { x: -4, z: 3 },
        chest: { x: -5 },
        head: { x: -6, z: -4, y: 6 },
        at: [0.01, 0, 0],
        rFoot: { x: -14 },
      }),
      k(3.2, STAND, L_HAND_ON_HIP, R_HAND_ON_HIP, {
        spine: { x: -4 },
        chest: { x: -5 },
        head: { x: -6, z: -6 },
      }),
    ],
  },

  /* ---- Reactions. A startled hop back, and the landing. */
  'react-jump': {
    free: true,
    seconds: 1.5,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.1, STAND, {
        at: [0, -0.03, 0],
        spine: { x: 12 },
        lThigh: { x: -18 },
        rThigh: { x: -18 },
        lShin: { x: 30 },
        rShin: { x: 30 },
        lArm: { z: -55, x: -30 },
        rArm: { z: 55, x: -30 },
        lFore: { y: -70 },
        rFore: { y: 70 },
      }),
      k(0.3, STAND, {
        at: [0, 0.07, -0.05],
        spine: { x: -16 },
        chest: { x: -8 },
        head: { x: -16 },
        lArm: { z: 10, x: -45 },
        rArm: { z: -10, x: -45 },
        lFore: { y: -30 },
        rFore: { y: 30 },
        lThigh: { x: -30 },
        rThigh: { x: -10 },
        lShin: { x: 50 },
        rShin: { x: 30 },
        lFoot: { x: 30 },
        rFoot: { x: 30 },
      }),
      k(0.55, STAND, {
        at: [0, -0.04, -0.08],
        spine: { x: 6 },
        head: { x: -6 },
        lArm: { z: -40, x: -40 },
        rArm: { z: 40, x: -40 },
        lFore: { y: -60 },
        rFore: { y: 60 },
        lThigh: { x: -30 },
        rThigh: { x: -30 },
        lShin: { x: 50 },
        rShin: { x: 50 },
        lFoot: { x: -10 },
        rFoot: { x: -10 },
      }),
      k(0.95, STAND, {
        at: [0, -0.01, -0.04],
        spine: { x: -3 },
        lArm: { z: -55, x: -30 },
        rArm: { z: 55, x: -30 },
        lFore: { y: -70 },
        rFore: { y: 70 },
        lThigh: { x: -8 },
        rThigh: { x: -8 },
        lShin: { x: 14 },
        rShin: { x: 14 },
      }),
      k(1.5, STAND),
    ],
  },
  cheer: {
    free: true,
    seconds: 1.4,
    loop: true,
    keys: [
      k(0, STAND, ARMS_UP_V, { head: { x: -12 }, lFore: { y: -10 }, rFore: { y: 10 } }),
      k(0.35, STAND, ARMS_UP_V, {
        at: [0, -0.025, 0],
        head: { x: -8 },
        lThigh: { x: -16 },
        rThigh: { x: -16 },
        lShin: { x: 30 },
        rShin: { x: 30 },
        lArm: { z: 48, x: -16 },
        rArm: { z: -48, x: -16 },
        lFore: { y: -30 },
        rFore: { y: 30 },
      }),
      k(0.7, STAND, ARMS_UP_V, {
        at: [0, 0.045, 0],
        head: { x: -18 },
        lArm: { z: 74, x: -6 },
        rArm: { z: -74, x: -6 },
        lFoot: { x: 30 },
        rFoot: { x: 30 },
      }),
      k(1.05, STAND, ARMS_UP_V, {
        at: [0, -0.015, 0],
        head: { x: -10 },
        lThigh: { x: -10 },
        rThigh: { x: -10 },
        lShin: { x: 18 },
        rShin: { x: 18 },
      }),
      k(1.4, STAND, ARMS_UP_V, { head: { x: -12 }, lFore: { y: -10 }, rFore: { y: 10 } }),
    ],
  },
  facepalm: {
    seconds: 2.8,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.45, STAND, R_FACEPALM, { spine: { x: 10 }, neck: { x: 10 }, head: { x: 22 } }),
      k(0.6, STAND, R_FACEPALM, { spine: { x: 13 }, neck: { x: 12 }, head: { x: 27 } }),
      k(1.2, STAND, R_FACEPALM, {
        spine: { x: 12 },
        neck: { x: 12 },
        head: { x: 25, y: 12 },
        lArm: { z: -76, x: 4 },
      }),
      k(1.8, STAND, R_FACEPALM, {
        spine: { x: 12 },
        neck: { x: 12 },
        head: { x: 25, y: -12 },
        lArm: { z: -76, x: 4 },
      }),
      k(2.4, STAND, R_FACEPALM, { spine: { x: 11 }, neck: { x: 12 }, head: { x: 24, y: 4 } }),
      k(2.8, STAND, R_FACEPALM, { spine: { x: 11 }, neck: { x: 12 }, head: { x: 24 } }),
    ],
  },
  laugh: {
    seconds: 1.2,
    loop: true,
    keys: [
      k(0, STAND, L_HAND_ON_BELLY, { spine: { x: -8 }, chest: { x: -4 }, head: { x: -16 } }),
      k(0.3, STAND, L_HAND_ON_BELLY, {
        spine: { x: -2 },
        chest: { x: 2 },
        head: { x: -8, z: 4 },
        at: [0, -0.01, 0],
        rArm: { z: 66, x: -22 },
        rFore: { y: 40 },
      }),
      k(0.6, STAND, L_HAND_ON_BELLY, { spine: { x: -9 }, chest: { x: -4 }, head: { x: -18 } }),
      k(0.9, STAND, L_HAND_ON_BELLY, {
        spine: { x: 4 },
        chest: { x: 4 },
        head: { x: -6, z: -4 },
        at: [0, -0.012, 0],
        rArm: { z: 66, x: -22 },
        rFore: { y: 40 },
      }),
      k(1.2, STAND, L_HAND_ON_BELLY, { spine: { x: -8 }, chest: { x: -4 }, head: { x: -16 } }),
    ],
  },
  shrug: {
    seconds: 1.9,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.35, STAND, {
        lShoulder: { z: 16 },
        rShoulder: { z: -16 },
        lArm: { z: -66, x: -14 },
        rArm: { z: 66, x: -14 },
        lFore: { dir: [0.72, 0.05, 0.69] },
        rFore: { dir: [-0.72, 0.05, 0.69] },
        lHand: { z: 30 },
        rHand: { z: -30 },
        head: { z: 14, x: -4 },
        neck: { z: 4 },
      }),
      k(1.2, STAND, {
        lShoulder: { z: 13 },
        rShoulder: { z: -13 },
        lArm: { z: -66, x: -14 },
        rArm: { z: 66, x: -14 },
        lFore: { dir: [0.72, 0.05, 0.69] },
        rFore: { dir: [-0.72, 0.05, 0.69] },
        lHand: { z: 30 },
        rHand: { z: -30 },
        head: { z: 12, x: -2 },
      }),
      k(1.9, STAND),
    ],
  },

  /* ---- Conversation. */
  talk: {
    seconds: 3.2,
    loop: true,
    keys: [
      k(0, STAND, { rArm: { z: 64, x: -28 }, rFore: { y: 55 }, head: { x: 0 } }),
      k(0.8, STAND, {
        rArm: { z: 58, x: -42 },
        rFore: { y: 72 },
        rHand: { z: -20 },
        head: { x: 5, y: -6 },
        spine: { y: -4 },
      }),
      k(1.6, STAND, {
        lArm: { z: -60, x: -34 },
        lFore: { y: -66 },
        lHand: { z: 20 },
        rArm: { z: 70, x: -14 },
        rFore: { y: 30 },
        head: { x: -3, y: 7 },
        spine: { y: 4 },
      }),
      k(2.4, STAND, {
        lArm: { z: -56, x: -30 },
        rArm: { z: 56, x: -30 },
        lFore: { y: -52 },
        rFore: { y: 52 },
        head: { x: 5, z: 4 },
      }),
      k(3.2, STAND, { rArm: { z: 64, x: -28 }, rFore: { y: 55 }, head: { x: 0 } }),
    ],
  },
  listen: {
    seconds: 4,
    loop: true,
    keys: [
      k(0, STAND, { head: { z: -6 } }),
      k(1.2, STAND, { head: { z: -6, x: 8 } }),
      k(1.6, STAND, { head: { z: -5, x: -2 } }),
      k(2.0, STAND, { head: { z: -5, x: 7 } }),
      k(3.0, STAND, { head: { z: 4, x: 1 }, spine: { z: -2 }, at: [-0.008, 0, 0] }),
      k(4, STAND, { head: { z: -6 } }),
    ],
  },

  /* ---- With somebody else. */
  hug: {
    seconds: 3.4,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.4, STAND, {
        spine: { x: 6 },
        lArm: { dir: [0.8, 0.14, 0.58] },
        rArm: { dir: [-0.8, 0.14, 0.58] },
        lFore: { dir: [0.55, 0.1, 0.83] },
        rFore: { dir: [-0.55, 0.1, 0.83] },
        head: { x: -6 },
      }),
      k(0.8, STAND, {
        spine: { x: 7, z: 5 },
        lArm: { dir: [0.28, 0.0, 0.96] },
        rArm: { dir: [-0.28, 0.0, 0.96] },
        lFore: { dir: [-0.94, 0.05, 0.33] },
        rFore: { dir: [0.94, 0.05, 0.33] },
        head: { z: 14, y: -10 },
        at: [-0.04, 0, 0.02],
      }),
      k(1.7, STAND, {
        spine: { x: 7, y: 6, z: 5 },
        lArm: { dir: [0.28, 0.0, 0.96] },
        rArm: { dir: [-0.28, 0.0, 0.96] },
        lFore: { dir: [-0.94, 0.05, 0.33] },
        rFore: { dir: [0.94, 0.05, 0.33] },
        head: { z: 16, y: -10 },
        at: [-0.034, 0, 0.02],
      }),
      k(2.5, STAND, {
        spine: { x: 7, y: -6, z: 5 },
        lArm: { dir: [0.28, 0.0, 0.96] },
        rArm: { dir: [-0.28, 0.0, 0.96] },
        lFore: { dir: [-0.94, 0.05, 0.33] },
        rFore: { dir: [0.94, 0.05, 0.33] },
        head: { z: 16, y: -10 },
        at: [-0.046, 0, 0.02],
      }),
      k(3.4, STAND),
    ],
  },
  /* The arms already round somebody, and a slow sway: for as long as it lasts. */
  'hug-held': {
    seconds: 4,
    loop: true,
    keys: [
      k(0, STAND, {
        spine: { x: 7, z: 5 },
        lArm: { dir: [0.28, -0.12, 0.95] },
        rArm: { dir: [-0.28, -0.12, 0.95] },
        lFore: { dir: [-0.94, 0, 0.33] },
        rFore: { dir: [0.94, 0, 0.33] },
        head: { z: 14, y: -10 },
        at: [-0.04, 0, 0.02],
      }),
      k(1.3, STAND, {
        spine: { x: 8, y: 3, z: 6 },
        lArm: { dir: [0.28, -0.12, 0.95] },
        rArm: { dir: [-0.28, -0.12, 0.95] },
        lFore: { dir: [-0.94, 0, 0.33] },
        rFore: { dir: [0.94, 0, 0.33] },
        head: { z: 16, y: -10 },
        at: [-0.034, 0, 0.02],
      }),
      k(2.7, STAND, {
        spine: { x: 7, y: -3, z: 5 },
        lArm: { dir: [0.28, -0.12, 0.95] },
        rArm: { dir: [-0.28, -0.12, 0.95] },
        lFore: { dir: [-0.94, 0, 0.33] },
        rFore: { dir: [0.94, 0, 0.33] },
        head: { z: 16, y: -10 },
        at: [-0.046, 0, 0.02],
      }),
      k(4, STAND, {
        spine: { x: 7, z: 5 },
        lArm: { dir: [0.28, -0.12, 0.95] },
        rArm: { dir: [-0.28, -0.12, 0.95] },
        lFore: { dir: [-0.94, 0, 0.33] },
        rFore: { dir: [0.94, 0, 0.33] },
        head: { z: 14, y: -10 },
        at: [-0.04, 0, 0.02],
      }),
    ],
  },
  'high-five': HIGH_FIVE,
  'high-five-left': mirrorClip(HIGH_FIVE),
  'hand-over': {
    seconds: 2.4,
    loop: false,
    keys: [
      k(0, STAND, { rArm: { z: 70, x: -24 }, rFore: { y: 60 } }),
      k(0.6, STAND, {
        spine: { x: 9 },
        rArm: { dir: [0.06, -0.22, 0.97] },
        rFore: { dir: [0.06, -0.05, 1] },
        head: { x: 4 },
        at: [0, 0, 0.015],
      }),
      k(1.5, STAND, {
        spine: { x: 9 },
        rArm: { dir: [0.06, -0.22, 0.97] },
        rFore: { dir: [0.06, -0.05, 1] },
        head: { x: 6 },
        at: [0, 0, 0.015],
      }),
      k(2.4, STAND),
    ],
  },
  receive: {
    seconds: 2.4,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.7, STAND, {
        spine: { x: 8 },
        lArm: { dir: [0.14, -0.35, 0.93] },
        rArm: { dir: [-0.14, -0.35, 0.93] },
        lFore: { dir: [-0.15, 0.05, 0.99] },
        rFore: { dir: [0.15, 0.05, 0.99] },
        lHand: { z: 30 },
        rHand: { z: -30 },
        head: { x: 8 },
      }),
      k(1.4, STAND, {
        spine: { x: 2 },
        lArm: { dir: [0.24, -0.82, 0.52] },
        rArm: { dir: [-0.24, -0.82, 0.52] },
        lFore: { dir: [-0.55, 0.35, 0.76] },
        rFore: { dir: [0.55, 0.35, 0.76] },
        head: { x: 10 },
      }),
      k(2.4, STAND, {
        lArm: { dir: [0.24, -0.82, 0.52] },
        rArm: { dir: [-0.24, -0.82, 0.52] },
        lFore: { dir: [-0.55, 0.35, 0.76] },
        rFore: { dir: [0.55, 0.35, 0.76] },
        head: { x: 2 },
      }),
    ],
  },

  /* ---- The comedy library. Cartoon tiptoe: hunched, paws up, knees high. */
  sneak: {
    seconds: 1.6,
    loop: true,
    moving: true,
    keys: [
      k(0, {
        spine: { x: 22 },
        chest: { x: 6 },
        head: { x: -22, y: 18 },
        lArm: { dir: [0.4, -0.25, 0.88] },
        rArm: { dir: [-0.4, -0.25, 0.88] },
        lFore: { dir: [0.05, 0.75, 0.66] },
        rFore: { dir: [-0.05, 0.75, 0.66] },
        lHand: { x: 50 },
        rHand: { x: 50 },
        lThigh: { x: -52 },
        lShin: { x: 78 },
        lFoot: { x: 30 },
        rThigh: { x: 14 },
        rShin: { x: 16 },
        rFoot: { x: 38 },
        at: [0, 0.005, 0],
      }),
      k(0.4, {
        spine: { x: 24 },
        chest: { x: 6 },
        head: { x: -24, y: 0 },
        lArm: { dir: [0.4, -0.2, 0.9] },
        rArm: { dir: [-0.4, -0.3, 0.87] },
        lFore: { dir: [0.05, 0.78, 0.62] },
        rFore: { dir: [-0.05, 0.72, 0.69] },
        lHand: { x: 50 },
        rHand: { x: 50 },
        lThigh: { x: -18 },
        lShin: { x: 30 },
        lFoot: { x: 40 },
        rThigh: { x: -14 },
        rShin: { x: 34 },
        rFoot: { x: 34 },
        at: [0, -0.02, 0],
      }),
      k(0.8, {
        spine: { x: 22 },
        chest: { x: 6 },
        head: { x: -22, y: -18 },
        lArm: { dir: [0.4, -0.25, 0.88] },
        rArm: { dir: [-0.4, -0.25, 0.88] },
        lFore: { dir: [0.05, 0.75, 0.66] },
        rFore: { dir: [-0.05, 0.75, 0.66] },
        lHand: { x: 50 },
        rHand: { x: 50 },
        rThigh: { x: -52 },
        rShin: { x: 78 },
        rFoot: { x: 30 },
        lThigh: { x: 14 },
        lShin: { x: 16 },
        lFoot: { x: 38 },
        at: [0, 0.005, 0],
      }),
      k(1.2, {
        spine: { x: 24 },
        chest: { x: 6 },
        head: { x: -24, y: 0 },
        lArm: { dir: [0.4, -0.3, 0.87] },
        rArm: { dir: [-0.4, -0.2, 0.9] },
        lFore: { dir: [0.05, 0.72, 0.69] },
        rFore: { dir: [-0.05, 0.78, 0.62] },
        lHand: { x: 50 },
        rHand: { x: 50 },
        rThigh: { x: -18 },
        rShin: { x: 30 },
        rFoot: { x: 40 },
        lThigh: { x: -14 },
        lShin: { x: 34 },
        lFoot: { x: 34 },
        at: [0, -0.02, 0],
      }),
      k(1.6, {
        spine: { x: 22 },
        chest: { x: 6 },
        head: { x: -22, y: 18 },
        lArm: { dir: [0.4, -0.25, 0.88] },
        rArm: { dir: [-0.4, -0.25, 0.88] },
        lFore: { dir: [0.05, 0.75, 0.66] },
        rFore: { dir: [-0.05, 0.75, 0.66] },
        lHand: { x: 50 },
        rHand: { x: 50 },
        lThigh: { x: -52 },
        lShin: { x: 78 },
        lFoot: { x: 30 },
        rThigh: { x: 14 },
        rShin: { x: 16 },
        rFoot: { x: 38 },
        at: [0, 0.005, 0],
      }),
    ],
  },
  /* Feet out from under him, down on his backside, dazed, then up as if nothing happened. */
  'slip-fall': {
    free: true,
    seconds: 4.6,
    loop: false,
    keys: [
      k(0, STAND, { spine: { x: 4 } }),
      k(0.16, STAND, {
        at: [0, 0.03, 0.03],
        spine: { x: -26 },
        chest: { x: -8 },
        head: { x: 10 },
        lThigh: { x: -72 },
        rThigh: { x: -38 },
        lShin: { x: 10 },
        rShin: { x: 24 },
        lFoot: { x: -20 },
        lArm: { z: 30, x: -40 },
        rArm: { z: -20, x: -50 },
        lFore: { y: -30 },
        rFore: { y: 40 },
      }),
      k(0.42, STAND, {
        at: [0, -0.2, 0.06],
        spine: { x: -42 },
        chest: { x: -10 },
        head: { x: 16 },
        lThigh: { x: -96 },
        rThigh: { x: -84 },
        lShin: { x: 6 },
        rShin: { x: 14 },
        lArm: { z: 50, x: -20 },
        rArm: { z: -40, x: -40 },
        lFore: { y: -20 },
        rFore: { y: 20 },
      }),
      k(0.6, STAND, {
        at: [0, -0.31, 0.02],
        spine: { x: -24 },
        chest: { x: 4 },
        head: { x: 20 },
        lThigh: { x: -84, z: 10 },
        rThigh: { x: -80, z: -10 },
        lShin: { x: 8 },
        rShin: { x: 12 },
        lFoot: { x: -16 },
        rFoot: { x: -16 },
        lArm: { dir: [0.5, -0.7, -0.5] },
        rArm: { dir: [-0.5, -0.7, -0.5] },
        lFore: { dir: [0.3, -0.9, -0.3] },
        rFore: { dir: [-0.3, -0.9, -0.3] },
      }),
      k(0.82, STAND, {
        at: [0, -0.3, 0.02],
        spine: { x: -10 },
        chest: { x: 2 },
        head: { x: 0 },
        lThigh: { x: -80, z: 12 },
        rThigh: { x: -76, z: -12 },
        lShin: { x: 16 },
        rShin: { x: 22 },
        lArm: { dir: [0.5, -0.75, -0.4] },
        rArm: { dir: [-0.5, -0.75, -0.4] },
        lFore: { dir: [0.3, -0.92, -0.2] },
        rFore: { dir: [-0.3, -0.92, -0.2] },
      }),
      k(1.5, STAND, {
        at: [0, -0.3, 0.02],
        spine: { x: -6, z: 6 },
        head: { x: 4, z: 14, y: 10 },
        lThigh: { x: -80, z: 12 },
        rThigh: { x: -76, z: -12 },
        lShin: { x: 18 },
        rShin: { x: 26 },
        lArm: { dir: [0.5, -0.75, -0.4] },
        rArm: { dir: [-0.5, -0.75, -0.4] },
        lFore: { dir: [0.3, -0.92, -0.2] },
        rFore: { dir: [-0.3, -0.92, -0.2] },
      }),
      k(1.95, STAND, {
        at: [0, -0.3, 0.02],
        spine: { x: -4, y: 10 },
        head: { x: -2, y: 40 },
        lThigh: { x: -80, z: 12 },
        rThigh: { x: -70, z: -12 },
        lShin: { x: 18 },
        rShin: { x: 40 },
        lArm: { dir: [0.5, -0.75, -0.4] },
        rArm: { dir: [-0.5, -0.75, -0.4] },
        lFore: { dir: [0.3, -0.92, -0.2] },
        rFore: { dir: [-0.3, -0.92, -0.2] },
      }),
      k(2.4, STAND, {
        at: [0, -0.3, 0.02],
        spine: { x: -4, y: -10 },
        head: { x: -2, y: -40 },
        lThigh: { x: -70, z: 12 },
        rThigh: { x: -96, z: -4 },
        lShin: { x: 30 },
        rShin: { x: 110 },
        lArm: { dir: [0.5, -0.75, -0.4] },
        rArm: { dir: [-0.5, -0.75, -0.4] },
        lFore: { dir: [0.3, -0.92, -0.2] },
        rFore: { dir: [-0.3, -0.92, -0.2] },
      }),
      k(2.95, STAND, {
        at: [0, -0.2, 0.04],
        spine: { x: 34 },
        head: { x: -20 },
        lThigh: { x: -40 },
        rThigh: { x: -100 },
        lShin: { x: 100 },
        rShin: { x: 110 },
        lFoot: { x: 20 },
        lArm: { z: -60, x: -40 },
        rArm: { dir: [-0.1, -0.9, 0.4] },
        rFore: { dir: [0.0, -0.95, 0.3] },
      }),
      k(3.45, STAND, { at: [0, 0, 0], spine: { x: 2 }, head: { x: -4, y: 12 } }),
      k(3.85, STAND, {
        spine: { x: 10, y: 10 },
        head: { x: 14, y: 10 },
        rArm: { dir: [0.4, -0.55, 0.73] },
        rFore: { dir: [0.9, -0.25, 0.35] },
        lArm: { z: -64, x: -8 },
      }),
      k(4.15, STAND, {
        spine: { x: 8, y: 6 },
        head: { x: 12, y: 8 },
        rArm: { dir: [0.4, -0.6, 0.69] },
        rFore: { dir: [0.92, -0.35, 0.2] },
        lArm: { z: -64, x: -8 },
      }),
      k(4.6, STAND, L_HAND_ON_HIP, R_HAND_ON_HIP, {
        spine: { x: -4 },
        chest: { x: -6 },
        head: { x: -10, z: -6 },
      }),
    ],
  },
  /* Caught: both paws whipped behind the back, standing very straight, rocking. */
  'hide-behind-back': {
    seconds: 2.6,
    loop: true,
    keys: [
      k(0, STAND, L_BEHIND_BACK, mirrorPose(L_BEHIND_BACK), {
        spine: { x: -6, y: 0 },
        chest: { x: -4 },
        lShoulder: { z: 8 },
        rShoulder: { z: -8 },
        head: { x: -4, z: 8 },
      }),
      k(0.65, STAND, L_BEHIND_BACK, mirrorPose(L_BEHIND_BACK), {
        spine: { x: -6, y: 6 },
        chest: { x: -4 },
        lShoulder: { z: 10 },
        rShoulder: { z: -10 },
        head: { x: -6, z: -6, y: -8 },
        rFoot: { x: -18 },
      }),
      k(1.3, STAND, L_BEHIND_BACK, mirrorPose(L_BEHIND_BACK), {
        spine: { x: -6, y: 0 },
        chest: { x: -4 },
        lShoulder: { z: 8 },
        rShoulder: { z: -8 },
        head: { x: -4, z: 8 },
      }),
      k(1.95, STAND, L_BEHIND_BACK, mirrorPose(L_BEHIND_BACK), {
        spine: { x: -6, y: -6 },
        chest: { x: -4 },
        lShoulder: { z: 10 },
        rShoulder: { z: -10 },
        head: { x: -6, z: -6, y: 8 },
        rFoot: { x: -18 },
      }),
      k(2.6, STAND, L_BEHIND_BACK, mirrorPose(L_BEHIND_BACK), {
        spine: { x: -6, y: 0 },
        chest: { x: -4 },
        lShoulder: { z: 8 },
        rShoulder: { z: -8 },
        head: { x: -4, z: 8 },
      }),
    ],
  },
  /* "Sorry, I have to take this." Turned away, a paw up for one second. */
  'fake-call': {
    seconds: 3,
    loop: true,
    keys: [
      k(0, STAND, R_PHONE_AT_EAR, {
        spine: { y: 18 },
        head: { y: 16, z: -8 },
        lArm: { z: -66, x: -36 },
        lFore: { y: -96 },
      }),
      k(0.6, STAND, R_PHONE_AT_EAR, {
        spine: { y: 18 },
        head: { y: 16, z: -8, x: 9 },
        lArm: { z: -66, x: -40 },
        lFore: { y: -100 },
      }),
      k(1.2, STAND, R_PHONE_AT_EAR, {
        spine: { y: 20 },
        head: { y: 18, z: -8, x: -2 },
        lArm: { z: -60, x: -50 },
        lFore: { y: -110 },
      }),
      k(1.9, STAND, R_PHONE_AT_EAR, {
        spine: { y: 16 },
        head: { y: 14, z: -10, x: 8 },
        lArm: { z: -66, x: -36 },
        lFore: { y: -96 },
        at: [0.008, 0, 0],
      }),
      k(2.5, STAND, R_PHONE_AT_EAR, {
        spine: { y: 18 },
        head: { y: 16, z: -8, x: 0 },
        lArm: { z: -66, x: -36 },
        lFore: { y: -96 },
      }),
      k(3, STAND, R_PHONE_AT_EAR, {
        spine: { y: 18 },
        head: { y: 16, z: -8 },
        lArm: { z: -66, x: -36 },
        lFore: { y: -96 },
      }),
    ],
  },
  /*
   * Caught mid-act: a jolt, then stock-still with the paws in the air. The
   * knees give and the feet stay flat on the floor: left to follow the
   * shins, the toes pointed down and he read as hanging in the air.
   */
  'caught-freeze': {
    seconds: 1.8,
    loop: false,
    keys: [
      k(0, STAND, { spine: { x: 6 } }),
      k(0.09, STAND, {
        at: [0, 0.02, -0.01],
        spine: { x: -10 },
        chest: { x: -6 },
        head: { x: -14 },
        lShoulder: { z: 16 },
        rShoulder: { z: -16 },
        lArm: { z: -36, x: -50 },
        rArm: { z: 36, x: -50 },
        lFore: { y: -84 },
        rFore: { y: 84 },
        lHand: { x: 30 },
        rHand: { x: 30 },
      }),
      k(0.24, STAND, {
        at: [0, -0.02, -0.01],
        spine: { x: -6 },
        chest: { x: -4 },
        head: { x: -9 },
        lShoulder: { z: 13 },
        rShoulder: { z: -13 },
        lArm: { z: -40, x: -46 },
        rArm: { z: 40, x: -46 },
        lFore: { y: -78 },
        rFore: { y: 78 },
        lHand: { x: 30 },
        rHand: { x: 30 },
        lThigh: { x: -12, z: 8 },
        rThigh: { x: -12, z: -8 },
        lShin: { x: 22 },
        rShin: { x: 22 },
        lFoot: { x: -10 },
        rFoot: { x: -10 },
      }),
      k(1.8, STAND, {
        at: [0, -0.02, -0.01],
        spine: { x: -6 },
        chest: { x: -4 },
        head: { x: -10 },
        lShoulder: { z: 14 },
        rShoulder: { z: -14 },
        lArm: { z: -40, x: -46 },
        rArm: { z: 40, x: -46 },
        lFore: { y: -80 },
        rFore: { y: 80 },
        lHand: { x: 30 },
        rHand: { x: 30 },
        lThigh: { x: -12, z: 8 },
        rThigh: { x: -12, z: -8 },
        lShin: { x: 22 },
        rShin: { x: 22 },
        lFoot: { x: -10 },
        rFoot: { x: -10 },
      }),
    ],
  },
  /* The whole head rolls with the eyes, then the paws drop in despair. */
  /*
   * The double take: a glance at the thing, back to his business as if it
   * were nothing, a beat of nothing, then the head whips round with a jolt
   * and holds. Anticipation (a small dip) before the snap; the hold is the joke.
   */
  'double-take': {
    seconds: 2.6,
    loop: false,
    breath: { degrees: 1.5, seconds: 1.1 },
    keys: [
      k(0, STAND),
      k(0.22, STAND, { head: { x: -2, y: -34 }, neck: { y: -8 } }),
      k(0.42, STAND, { head: { x: -2, y: -34 }, neck: { y: -8 } }),
      k(0.66, STAND, { head: { x: 2, y: 4 }, spine: { x: 3 } }),
      k(0.9, STAND, { head: { x: 6, y: 2 }, spine: { x: 4 } }),
      k(1.0, STAND, {
        at: [0, -0.012, 0],
        head: { x: 10, y: 0 },
        spine: { x: 8 },
        lArm: { z: -78, x: -4 },
        rArm: { z: 78, x: -4 },
      }),
      k(1.12, STAND, {
        at: [0, 0.018, -0.03],
        spine: { x: -10, y: -10 },
        chest: { x: -6, y: -6 },
        neck: { y: -14 },
        head: { x: -14, y: -40 },
        lArm: { z: -52, x: -26 },
        rArm: { z: 50, x: -36 },
        lFore: { y: -64 },
        rFore: { y: 70 },
        lHand: { z: -20 },
        rHand: { z: 20 },
      }),
      k(1.9, STAND, {
        at: [0, 0.014, -0.028],
        spine: { x: -9, y: -10 },
        chest: { x: -6, y: -6 },
        neck: { y: -14 },
        head: { x: -13, y: -38 },
        lArm: { z: -54, x: -24 },
        rArm: { z: 52, x: -34 },
        lFore: { y: -62 },
        rFore: { y: 68 },
        lHand: { z: -20 },
        rHand: { z: 20 },
      }),
      k(2.6, STAND, { head: { x: -4, y: -26 }, neck: { y: -6 }, spine: { y: -4 } }),
    ],
  },
  'eye-roll': {
    seconds: 2.2,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.35, STAND, { head: { x: -16, y: 14 }, neck: { x: -4 } }),
      k(0.8, STAND, { head: { x: -20, y: -12, z: -6 }, neck: { x: -6 }, spine: { x: -4 } }),
      k(1.2, STAND, {
        head: { x: 6, y: -6, z: 10 },
        spine: { x: 6 },
        lArm: { z: -50, x: -24 },
        rArm: { z: 50, x: -24 },
        lFore: { y: -40 },
        rFore: { y: 40 },
      }),
      k(1.5, STAND, { head: { x: 8, z: 8 }, spine: { x: 8 }, lArm: { z: -80 }, rArm: { z: 80 } }),
      k(2.2, STAND, { head: { x: 4, z: 6 }, spine: { x: 4 } }),
    ],
  },
  /* Hugging himself, hunched, knees together. The tremble is baked over it. */
  shiver: {
    seconds: 1.6,
    loop: true,
    shiver: 2.4,
    keys: [
      k(0, STAND, L_HUG_SELF, mirrorPose(L_HUG_SELF), {
        spine: { x: 12 },
        chest: { x: 6 },
        head: { x: 8 },
        lShoulder: { z: 14 },
        rShoulder: { z: -14 },
        lThigh: { z: -6, x: -6 },
        rThigh: { z: 6, x: -6 },
        lShin: { x: 12 },
        rShin: { x: 12 },
        at: [0, -0.01, 0],
      }),
      k(0.8, STAND, L_HUG_SELF, mirrorPose(L_HUG_SELF), {
        spine: { x: 14 },
        chest: { x: 7 },
        head: { x: 10, z: 4 },
        lShoulder: { z: 16 },
        rShoulder: { z: -16 },
        lThigh: { z: -7, x: -8 },
        rThigh: { z: 7, x: -8 },
        lShin: { x: 16 },
        rShin: { x: 16 },
        at: [0, -0.015, 0],
      }),
      k(1.6, STAND, L_HUG_SELF, mirrorPose(L_HUG_SELF), {
        spine: { x: 12 },
        chest: { x: 6 },
        head: { x: 8 },
        lShoulder: { z: 14 },
        rShoulder: { z: -14 },
        lThigh: { z: -6, x: -6 },
        rThigh: { z: 6, x: -6 },
        lShin: { x: 12 },
        rShin: { x: 12 },
        at: [0, -0.01, 0],
      }),
    ],
  },

  /* ---- Travel and the airfield (Lane D). */
  /* Ground crew: the marshaller's come-ahead, both wands up and beckoning back over the head. */
  marshal: {
    seconds: 1.4,
    loop: true,
    keys: [0, 0.7, 1.4].map((t, i) =>
      k(t, STAND, {
        spine: { x: -2 },
        lArm: { dir: i === 1 ? [0.35, 0.92, -0.18] : [0.5, 0.78, 0.38] },
        lFore: { dir: i === 1 ? [-0.25, 0.75, -0.6] : [-0.1, 0.98, 0.15] },
        rArm: { dir: i === 1 ? [-0.35, 0.92, -0.18] : [-0.5, 0.78, 0.38] },
        rFore: { dir: i === 1 ? [0.25, 0.75, -0.6] : [0.1, 0.98, 0.15] },
        head: { x: -6 },
      }),
    ),
  },
  /* Ground crew: a bag swung from the cart onto the belt, and back for the next. */
  'load-bag': {
    seconds: 2.4,
    loop: true,
    keys: [
      k(0, STAND, {
        spine: { x: 34, y: -24 },
        at: [0, -0.06, 0],
        lThigh: { x: -30 },
        rThigh: { x: -30 },
        lShin: { x: 40 },
        rShin: { x: 40 },
        lArm: { dir: [0.2, -0.9, 0.4] },
        rArm: { dir: [-0.1, -0.9, 0.4] },
        lFore: { dir: [-0.2, -0.85, 0.5] },
        rFore: { dir: [0.2, -0.85, 0.5] },
      }),
      k(0.9, STAND, {
        spine: { x: 6, y: 10 },
        lArm: { dir: [0.25, -0.3, 0.92] },
        rArm: { dir: [-0.25, -0.3, 0.92] },
        lFore: { dir: [-0.3, 0.1, 0.95] },
        rFore: { dir: [0.3, 0.1, 0.95] },
      }),
      k(1.3, STAND, {
        spine: { x: 10, y: 40 },
        lArm: { dir: [0.6, -0.1, 0.78] },
        rArm: { dir: [0.1, -0.1, 0.99] },
        lFore: { dir: [0.3, 0.1, 0.95] },
        rFore: { dir: [0.6, 0.1, 0.78] },
      }),
      k(2.4, STAND, {
        spine: { x: 34, y: -24 },
        at: [0, -0.06, 0],
        lThigh: { x: -30 },
        rThigh: { x: -30 },
        lShin: { x: 40 },
        rShin: { x: 40 },
        lArm: { dir: [0.2, -0.9, 0.4] },
        rArm: { dir: [-0.1, -0.9, 0.4] },
        lFore: { dir: [-0.2, -0.85, 0.5] },
        rFore: { dir: [0.2, -0.85, 0.5] },
      }),
    ],
  },
  ...ACTING_CLIP_DEFS,
  ...CHORE_CLIP_DEFS,
  ...TRAVEL_CLIP_DEFS,
  ...BED_CLIP_DEFS,
  ...SIT_CLIP_DEFS,
  ...STAND_CLIP_DEFS,
  ...EVERYDAY_CLIP_DEFS,
};

/**
 * The face a clip wears when nobody has asked for one, by seconds into it.
 * A caller's `expression` always wins.
 */
export const CLIP_FACES: Partial<
  Readonly<
    Record<AuthoredClip, readonly { readonly at: number; readonly expression: Expression }[]>
  >
> = {
  'sleep-bed': [{ at: 0, expression: 'asleep' }],
  'sleep-sofa': [{ at: 0, expression: 'asleep' }],
  argue: [{ at: 0, expression: 'angry' }],
  'argue-point': [{ at: 0, expression: 'angry' }],
  'hands-hips': [{ at: 0, expression: 'frustrated' }],
  'react-jump': [
    { at: 0, expression: 'surprised' },
    { at: 1.2, expression: 'embarrassed' },
  ],
  cheer: [{ at: 0, expression: 'happy' }],
  facepalm: [{ at: 0, expression: 'frustrated' }],
  laugh: [{ at: 0, expression: 'happy' }],
  shrug: [{ at: 0, expression: 'smug' }],
  talk: [{ at: 0, expression: 'happy' }],
  hug: [{ at: 0, expression: 'happy' }],
  'high-five': [{ at: 0, expression: 'happy' }],
  'high-five-left': [{ at: 0, expression: 'happy' }],
  'hand-over': [{ at: 0, expression: 'smug' }],
  receive: [
    { at: 0, expression: 'surprised' },
    { at: 1.1, expression: 'happy' },
  ],
  sneak: [{ at: 0, expression: 'guilty' }],
  'slip-fall': [
    { at: 0, expression: 'surprised' },
    { at: 0.8, expression: 'frustrated' },
    { at: 1.7, expression: 'embarrassed' },
    { at: 3.5, expression: 'smug' },
  ],
  'hide-behind-back': [{ at: 0, expression: 'guilty' }],
  'fake-call': [{ at: 0, expression: 'smug' }],
  'caught-freeze': [{ at: 0, expression: 'surprised' }],
  'double-take': [
    { at: 0, expression: 'neutral' },
    { at: 1.02, expression: 'surprised' },
  ],
  'eye-roll': [{ at: 0, expression: 'frustrated' }],
  shiver: [{ at: 0, expression: 'sad' }],
  marshal: [{ at: 0, expression: 'happy' }],
  ...ACTING_CLIP_FACES,
  ...CHORE_CLIP_FACES,
  ...TRAVEL_CLIP_FACES,
  ...BED_CLIP_FACES,
  ...EVERYDAY_CLIP_FACES,
};

/** The face a clip wears `seconds` into it, or null for none. */
export function clipFace(clip: AuthoredClip | null, seconds: number): Expression | null {
  if (clip === null) return null;
  let face: Expression | null = null;
  for (const beat of CLIP_FACES[clip] ?? []) if (seconds >= beat.at) face = beat.expression;
  return face;
}

/** How a clip authored to move is paced. */
export const CLIP_PACE = {
  /** The sneak's authored pace, as a share of the walk speed. */
  sneakShareOfWalk: 0.45,
  /** Its rate when he stops mid-sneak: a frozen tiptoe, barely moving. */
  sneakStandingRate: 0.25,
} as const;
