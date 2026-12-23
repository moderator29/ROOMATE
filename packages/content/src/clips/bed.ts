/**
 * Going to bed, asleep, and getting up (22 December).
 *
 * The founder's word for the old one was that it looked like he had fallen
 * over: a standing body tipped flat on its back. A person goes to bed in
 * beats, and these clips are those beats: back up to the bed, hop up onto
 * its edge, a stretch, lean over sideways onto the pillow as the legs come
 * up, curl, settle. Asleep he lies on his side, knees drawn up, paws by his
 * face, breathing, and shifts now and then. Getting up is the same beats
 * backwards, so the stretch on the edge of the bed is how he wakes.
 *
 * The clip is only the body. Where the body is (on the floor, on the edge,
 * on the mattress with his head on the pillow) is solved from the drawn
 * bones every frame (`scene/bedStage.ts`), so nothing here knows how high a
 * bed is. The rig scrubs `bed-in` by how far into bed he is, which is why
 * the key times are shares of `BED_BEATS` and not seconds of their own.
 *
 * Written for lying on his left side; the right is the mirror.
 */

import type { AuthoredClipDef, KeyPose } from './keys.js';
import type { Expression } from '../face/expressions.js';
import { STAND, k, mirrorClip } from './kit.js';

/** Where each beat of getting into bed ends, as a share of the whole. */
export const BED_BEATS = {
  /** Turned round, backed up to the side of the bed. */
  backed: 0.14,
  /** Crouched, paws back on the mattress. */
  crouched: 0.21,
  /** Up: sat on the edge, legs hanging. */
  up: 0.32,
  /** The stretch done, a paw planted towards the pillow. */
  sat: 0.5,
  /** Legs up, lowered onto his elbow; and how long he rests on it. */
  elbow: 0.655,
  elbowHeld: 0.7,
  /** Laid over on his side, legs up, curled. */
  over: 0.82,
  /** Nestled, and the cover up. */
  done: 1,
} as const;

/**
 * The steps round to the bedside, as shares of the whole: when each foot is
 * in the air. The foot on the pillow's side goes first, then the other, then
 * the first again to bring them level. Between steps a foot stays where it
 * was put (`scene/footPlant.ts`); they leave the floor for good `liftOff`
 * after the crouch.
 */
export const BED_STEPS = {
  first: [
    [0.004, 0.046],
    [0.09, 0.136],
  ],
  second: [[0.046, 0.09]],
  liftOff: 0.03,
} as const;

/** The seconds the keys are written across; the rig scrubs it, so this is only its length. */
export const BED_IN_SECONDS = 4;

/**
 * Asleep on his left side, calm: nearly straight down the bed, both arms
 * down in front of him under the cover. Nothing at his face, nothing
 * sticking out.
 */
const CURLED: KeyPose = {
  spine: { x: 2, z: -3 },
  chest: { x: 2 },
  upperChest: { x: 1 },
  neck: { x: 2, z: 6 },
  /* Chin a little tucked, the head tipped up off the mattress onto the pillow. */
  head: { x: 2, z: 10, y: 4 },
  /* The under arm: forward and down, the forearm folded in front of his middle, the paw loose. */
  lArm: { dir: [0.2, -0.55, 0.81] },
  lFore: { dir: [0.0, -0.55, 0.84] },
  lHand: { x: -24 },
  /* The top arm: down along his side and over it, the forearm forward of his middle. */
  rArm: { dir: [-0.45, -0.8, 0.4] },
  rFore: { dir: [0.45, -0.4, 0.8] },
  rHand: { x: -8 },
  /* Knees only a little bent, the top one a touch further so it rests ahead of the other. */
  lThigh: { x: 6, z: 4 },
  lShin: { x: 14 },
  lFoot: { x: 22 },
  rThigh: { x: -6, z: 8 },
  rShin: { x: 24 },
  rFoot: { x: 26 },
};

/** Sat on the edge of the bed, legs hanging, a paw each side on the mattress. */
const ON_EDGE: KeyPose = {
  spine: { x: -4 },
  chest: { x: 2 },
  head: { x: 4 },
  /* A paw each side, a little behind him on the mattress, taking some of his weight. */
  lArm: { dir: [0.62, -0.74, -0.25] },
  lFore: { dir: [0.2, -0.97, -0.1] },
  rArm: { dir: [-0.62, -0.74, -0.25] },
  rFore: { dir: [-0.2, -0.97, -0.1] },
  /* Knees a little lower than his hips and his shins straight down: legs that hang, however short. */
  lThigh: { x: -66, z: 8 },
  rThigh: { x: -66, z: -8 },
  lShin: { x: 68 },
  rShin: { x: 68 },
  lFoot: { x: 18 },
  rFoot: { x: 18 },
};

const at = (share: number): number => share * BED_IN_SECONDS;

const BED_IN: AuthoredClipDef = {
  free: true,
  seconds: BED_IN_SECONDS,
  loop: false,
  keys: [
    k(0, STAND),
    /* Three small steps round as he turns his back to the bed: his feet are placed by the rig (`BED_STEPS`). */
    k(at(0.045), STAND, { spine: { x: 5, y: -8 }, head: { y: -22, x: 4 } }),
    k(at(0.095), STAND, { spine: { x: 5, y: -4 }, head: { y: -26, x: 6 } }),
    k(at(BED_BEATS.backed), STAND, { head: { y: -18, x: 8 }, spine: { x: 6 } }),
    /* Down, paws reaching back for the mattress. */
    k(at(BED_BEATS.crouched), STAND, {
      spine: { x: 24 },
      chest: { x: 8 },
      head: { x: -14 },
      lArm: { dir: [0.5, -0.55, -0.67] },
      lFore: { dir: [0.2, -0.9, -0.38] },
      rArm: { dir: [-0.5, -0.55, -0.67] },
      rFore: { dir: [-0.2, -0.9, -0.38] },
      lThigh: { x: -46 },
      rThigh: { x: -46 },
      lShin: { x: 82 },
      rShin: { x: 82 },
      lFoot: { x: -34 },
      rFoot: { x: -34 },
    }),
    /* The push: arms straight down behind him, legs leaving the floor. */
    k(at(0.265), STAND, {
      spine: { x: 10 },
      head: { x: -6 },
      lArm: { dir: [0.42, -0.86, -0.28] },
      lFore: { dir: [0.2, -0.97, -0.1] },
      rArm: { dir: [-0.42, -0.86, -0.28] },
      rFore: { dir: [-0.2, -0.97, -0.1] },
      /* Knees up as he goes: he lands sat, never stood. */
      lThigh: { x: -70, z: 6 },
      rThigh: { x: -70, z: -6 },
      lShin: { x: 70 },
      rShin: { x: 70 },
      lFoot: { x: 20 },
      rFoot: { x: 20 },
    }),
    /* Landed: a little back, then forward as the mattress gives. */
    k(at(BED_BEATS.up), ON_EDGE, { spine: { x: -6 }, head: { x: 6 } }),
    k(at(0.355), ON_EDGE, { spine: { x: 12 }, chest: { x: 6 }, head: { x: -6 } }),
    /* Elbows bend first, paws into his lap: the arms never swing out straight. */
    k(at(0.368), ON_EDGE, {
      lArm: { dir: [0.5, -0.78, 0.38] },
      lFore: { dir: [-0.2, 0.1, 0.97] },
      rArm: { dir: [-0.5, -0.78, 0.38] },
      rFore: { dir: [0.2, 0.1, 0.97] },
    }),
    /* Up through bent elbows: paws in front of his chest, never an arm straight out. */
    k(at(0.383), ON_EDGE, {
      spine: { x: 2 },
      head: { x: -8 },
      lArm: { dir: [0.7, -0.1, 0.5] },
      lFore: { dir: [-0.35, 0.7, 0.62] },
      rArm: { dir: [-0.7, -0.1, 0.5] },
      rFore: { dir: [0.35, 0.7, 0.62] },
    }),
    /* A yawn and a stretch: one elbow up and out with the paw behind his head, the other paw to his mouth. */
    k(at(0.41), ON_EDGE, {
      spine: { x: -8 },
      chest: { x: -6 },
      head: { x: -14 },
      lArm: { dir: [0.72, 0.62, 0.0] },
      lFore: { dir: [-0.62, 0.74, 0.1] },
      rArm: { dir: [-0.42, -0.22, 0.88] },
      rFore: { dir: [0.46, 0.78, 0.42] },
      lShin: { x: 60 },
      rShin: { x: 70 },
    }),
    k(at(0.433), ON_EDGE, {
      spine: { x: -4 },
      head: { x: -8, y: 6 },
      lArm: { dir: [0.72, 0.05, 0.45] },
      lFore: { dir: [-0.3, 0.45, 0.84] },
      rArm: { dir: [-0.72, 0.05, 0.45] },
      rFore: { dir: [0.3, 0.45, 0.84] },
    }),
    k(at(0.455), ON_EDGE, {
      spine: { x: 2 },
      head: { x: 4, y: 12 },
      /* Down through bent elbows, never straight out to the sides. */
      lArm: { dir: [0.6, -0.5, 0.3] },
      lFore: { dir: [0.3, -0.9, 0.2] },
      rArm: { dir: [-0.6, -0.55, 0.4] },
      rFore: { dir: [-0.1, -0.3, 0.95] },
    }),
    /* A paw planted towards the pillow, looking at it. */
    k(at(BED_BEATS.sat), ON_EDGE, {
      spine: { x: 6, z: -8 },
      head: { x: 6, y: 28, z: -6 },
      lArm: { dir: [0.92, -0.36, 0.1] },
      lFore: { dir: [0.55, -0.83, 0.05] },
      rArm: { dir: [-0.5, -0.7, 0.5] },
      rFore: { dir: [-0.1, -0.5, 0.86] },
    }),
    /* His feet come up off the floor and in under him before he turns: heels to his seat, knees high. */
    k(at(0.538), ON_EDGE, {
      spine: { x: 8, z: -2 },
      head: { x: 4, y: 22, z: 2 },
      lArm: { dir: [0.92, -0.38, 0.12] },
      lFore: { dir: [0.52, -0.72, 0.46] },
      rArm: { dir: [-0.42, -0.66, 0.62] },
      rFore: { dir: [0.05, -0.4, 0.92] },
      lThigh: { x: -100, z: 4 },
      rThigh: { x: -96, z: 0 },
      lShin: { x: 104 },
      rShin: { x: 100 },
      lFoot: { x: 20 },
      rFoot: { x: 22 },
    }),
    /* The legs come up first, his body still nearly upright over them. */
    k(at(0.575), ON_EDGE, {
      spine: { x: 8, z: 6 },
      chest: { x: 4, z: 4 },
      neck: { z: 6 },
      head: { x: 2, y: 16, z: 12 },
      lArm: { dir: [0.9, -0.4, 0.15] },
      lFore: { dir: [0.5, -0.6, 0.62] },
      rArm: { dir: [-0.3, -0.6, 0.74] },
      rFore: { dir: [0.2, -0.3, 0.93] },
      /* Knees high and shins out: his feet go over the edge of the mattress, never through it. */
      lThigh: { x: -96, z: 4 },
      rThigh: { x: -88, z: 0 },
      lShin: { x: 92 },
      rShin: { x: 84 },
      lFoot: { x: 20 },
      rFoot: { x: 24 },
    }),
    /* Down onto his elbow: the forearm along the mattress, his head held up off it. */
    k(at(BED_BEATS.elbow), CURLED, {
      spine: { x: 10, z: 8 },
      chest: { x: 6, z: 6 },
      neck: { x: 0, z: 12 },
      head: { x: 0, y: 10, z: 20 },
      lArm: { dir: [0.79, -0.6, 0.12] },
      lFore: { dir: [0.2, -0.1, 0.97] },
      rArm: { dir: [-0.15, -0.55, 0.82] },
      rFore: { dir: [0.35, 0.1, 0.93] },
      rThigh: { x: -62, z: 6 },
      rShin: { x: 66 },
    }),
    k(at(BED_BEATS.elbowHeld), CURLED, {
      spine: { x: 10, z: 6 },
      chest: { x: 6, z: 4 },
      neck: { x: 0, z: 12 },
      head: { x: 2, y: 8, z: 18 },
      lArm: { dir: [0.72, -0.5, 0.3] },
      lFore: { dir: [0.1, 0.1, 0.99] },
      rArm: { dir: [0.0, -0.5, 0.87] },
      rFore: { dir: [0.4, 0.2, 0.9] },
    }),
    /* The elbow slides out from under him and his head follows it down. */
    k(at(0.765), CURLED, {
      neck: { x: 2, z: 10 },
      head: { x: 2, y: 6, z: 16 },
      lArm: { dir: [0.4, 0.0, 0.92] },
      lFore: { dir: [-0.05, 0.6, 0.8] },
    }),
    /* Down: the head still a little off the pillow. */
    k(at(BED_BEATS.over), CURLED, { head: { x: 4, z: 2, y: 6 } }),
    /* His top paw goes down to his hip for the cover's edge as his head nestles in. */
    k(at(0.895), CURLED, {
      head: { x: 8, z: 4, y: 2 },
      spine: { x: 15, z: -3 },
      rArm: { dir: [0.25, -0.82, 0.5] },
      rFore: { dir: [0.3, -0.86, 0.4] },
      rHand: { x: 10 },
    }),
    /* And brings it up to his chest, then the arm goes down under it. */
    k(at(0.965), CURLED, { rArm: { dir: [0.3, -0.5, 0.81] }, rFore: { dir: [0.5, 0.6, 0.62] } }),
    k(at(BED_BEATS.done), CURLED),
  ],
};

/** Asleep. A long loop, so the shift in it comes round rarely enough to be noticed. */
const BED_SLEEP: AuthoredClipDef = {
  free: true,
  seconds: 12.6,
  loop: true,
  breath: { degrees: 3.2, seconds: 4.2 },
  keys: [
    k(0, CURLED),
    k(6.2, CURLED),
    /* A shift in his sleep: the head rubs into the pillow, the top paw and knee move. */
    k(7.1, CURLED, {
      head: { x: 8, z: 4, y: 0 },
      spine: { x: 9, z: -5 },
      rThigh: { x: -36, z: 8 },
      rShin: { x: 50 },
    }),
    k(8.1, CURLED, { head: { x: 5, z: 8, y: 6 } }),
    k(9.2, CURLED),
    k(12.6, CURLED),
  ],
};

export const BED_CLIP_NAMES = ['bed-in', 'bed-in-right', 'bed-sleep', 'bed-sleep-right'] as const;
export type BedClip = (typeof BED_CLIP_NAMES)[number];

export const BED_CLIP_DEFS: Readonly<Record<BedClip, AuthoredClipDef>> = {
  'bed-in': BED_IN,
  'bed-in-right': mirrorClip(BED_IN),
  'bed-sleep': BED_SLEEP,
  'bed-sleep-right': mirrorClip(BED_SLEEP),
};

const IN_FACES = [
  { at: at(0.37), expression: 'sleepy' },
  { at: at(0.395), expression: 'yawn' },
  { at: at(0.44), expression: 'sleepy' },
  { at: at(0.86), expression: 'asleep' },
] as const satisfies readonly { readonly at: number; readonly expression: Expression }[];

export const BED_CLIP_FACES: Readonly<
  Record<BedClip, readonly { readonly at: number; readonly expression: Expression }[]>
> = {
  'bed-in': IN_FACES,
  'bed-in-right': IN_FACES,
  'bed-sleep': [{ at: 0, expression: 'asleep' }],
  'bed-sleep-right': [{ at: 0, expression: 'asleep' }],
};

/** The clip that gets him into bed onto this side, and the one he sleeps in. */
export function bedClips(leftSideDown: boolean): {
  readonly into: BedClip;
  readonly asleep: BedClip;
} {
  return leftSideDown
    ? { into: 'bed-in', asleep: 'bed-sleep' }
    : { into: 'bed-in-right', asleep: 'bed-sleep-right' };
}
