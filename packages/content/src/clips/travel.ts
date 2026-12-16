/**
 * Life in a seat: the clips a raccoon plays sitting on a train, a plane or
 * in a car (the founder, 16 December: arguing, talking, sipping from a can,
 * on the phone, dozing, the seatbelt). Keyed on the shared rig like every
 * authored clip, so all nineteen raccoons have every one, at no download.
 *
 * All of them are `free` and sit on the same hips and legs as `seated`
 * (`acting.ts`): knees bent over the cushion's edge, feet flat on the floor.
 * The scene puts the seat under him through the rest system.
 */

import type { Expression } from '../face/expressions.js';
import type { TravelClip } from './authored.js';
import { SEATED } from './acting.js';
import { k } from './kit.js';
import type { AuthoredClipDef, KeyPose } from './keys.js';

/** The right paw resting on the knee, as `SEATED` has it. */
const R_REST: KeyPose = {
  rArm: { dir: [-0.2, -0.86, 0.46] },
  rFore: { dir: [-0.04, -0.55, 0.83] },
};

/** A can held at the chest, ready. */
const R_CAN_CHEST: KeyPose = {
  rArm: { dir: [-0.24, -0.84, 0.48] },
  rFore: { dir: [0.18, 0.12, 0.98] },
  rHand: { x: 0 },
};

/** The can at the mouth: elbow out and up, the forearm folded back to the face. */
const R_CAN_MOUTH: KeyPose = {
  rArm: { dir: [-0.3, -0.42, 0.86] },
  rFore: { dir: [0.42, 0.86, 0.28] },
  rHand: { x: -18 },
};

/** A phone in the right paw, low at the chest, read with the head down. */
const R_PHONE_LOW: KeyPose = {
  rArm: { dir: [-0.18, -0.86, 0.47] },
  rFore: { dir: [0.3, 0.32, 0.9] },
  rHand: { x: -24 },
  lArm: { dir: [0.18, -0.86, 0.47] },
  lFore: { dir: [-0.36, 0.2, 0.91] },
  neck: { x: 8 },
  head: { x: 18 },
};

/** Talking with the paws while seated: one open palm out, then the other. */
const TALK_R: KeyPose = {
  rArm: { dir: [-0.42, -0.62, 0.66] },
  rFore: { dir: [-0.3, 0.3, 0.9] },
  rHand: { z: -18 },
};
const TALK_L: KeyPose = {
  lArm: { dir: [0.42, -0.62, 0.66] },
  lFore: { dir: [0.3, 0.3, 0.9] },
  lHand: { z: 18 },
};

/** Both paws thrown up and out: a seated row at its height. */
const ROW_BOTH: KeyPose = {
  lArm: { dir: [0.62, -0.2, 0.76] },
  rArm: { dir: [-0.62, -0.2, 0.76] },
  lFore: { dir: [0.4, 0.6, 0.7] },
  rFore: { dir: [-0.4, 0.6, 0.7] },
  spine: { x: 6 },
  head: { x: -10 },
};

/** A finger jabbed across the aisle. */
const ROW_POINT: KeyPose = {
  rArm: { dir: [-0.2, -0.2, 0.96] },
  rFore: { dir: [0.05, 0.12, 0.99] },
  rHand: { x: -10 },
  spine: { x: 10, y: -6 },
  head: { x: -8, y: 4 },
};

/** Both paws down to the hips, finding the two halves of the belt. */
const BELT_FIND: KeyPose = {
  lArm: { dir: [0.42, -0.86, 0.28] },
  rArm: { dir: [-0.42, -0.86, 0.28] },
  lFore: { dir: [0.2, -0.9, 0.38] },
  rFore: { dir: [-0.2, -0.9, 0.38] },
  spine: { x: 10 },
  head: { x: 22 },
};

/** The two halves brought together over the lap. */
const BELT_JOIN: KeyPose = {
  lArm: { dir: [0.24, -0.88, 0.42] },
  rArm: { dir: [-0.24, -0.88, 0.42] },
  lFore: { dir: [-0.55, -0.3, 0.78] },
  rFore: { dir: [0.55, -0.3, 0.78] },
  spine: { x: 12 },
  head: { x: 26 },
};

/** Clips that sit, and what they do. Seconds, keys and loop. */
export const TRAVEL_CLIP_DEFS: Readonly<Record<TravelClip, AuthoredClipDef>> = {
  /* Talking across to the one beside him: easy gestures, a lean in. */
  'seated-talk': {
    free: true,
    seconds: 3.6,
    loop: true,
    breath: { degrees: 2, seconds: 3.6 },
    keys: [
      k(0, SEATED, { head: { x: 2, y: 22 } }),
      k(0.7, SEATED, TALK_R, { head: { x: 0, y: 26 }, spine: { y: 6 } }),
      k(1.5, SEATED, R_REST, { head: { x: 4, y: 20 }, spine: { y: 4 } }),
      k(2.2, SEATED, TALK_L, TALK_R, { head: { x: -2, y: 24 }, spine: { x: -2, y: 8 } }),
      k(3.0, SEATED, { head: { x: 3, y: 18 } }),
      k(3.6, SEATED, { head: { x: 2, y: 22 } }),
    ],
  },
  /* Listening to the one beside him: turned in, slow nods, a small laugh. */
  'seated-listen': {
    free: true,
    seconds: 4,
    loop: true,
    breath: { degrees: 2, seconds: 4 },
    keys: [
      k(0, SEATED, { head: { x: 2, y: -22, z: -4 } }),
      k(1.0, SEATED, { head: { x: 9, y: -22, z: -4 } }),
      k(1.4, SEATED, { head: { x: 0, y: -22, z: -4 } }),
      k(1.8, SEATED, { head: { x: 8, y: -22, z: -3 } }),
      k(2.8, SEATED, { head: { x: -6, y: -18 }, spine: { x: -6 }, chest: { x: -3 } }),
      k(3.2, SEATED, { head: { x: 2, y: -20 } }),
      k(4, SEATED, { head: { x: 2, y: -22, z: -4 } }),
    ],
  },
  /* A row from the seat: both paws up, a jab across, a fold of the arms. */
  'seated-argue': {
    free: true,
    seconds: 2.8,
    loop: true,
    keys: [
      k(0, SEATED, ROW_BOTH),
      k(0.6, SEATED, ROW_POINT),
      k(1.0, SEATED, ROW_POINT, { rFore: { dir: [0.1, 0.22, 0.97] }, head: { x: -12, y: 6 } }),
      k(1.5, SEATED, ROW_BOTH, { spine: { x: 10 }, head: { x: -14 } }),
      k(2.1, SEATED, TALK_L, { spine: { x: 4, y: 6 }, head: { x: -6, y: -4 } }),
      k(2.8, SEATED, ROW_BOTH),
    ],
  },
  /* Lift, tilt, sip, lower, and a breath before the next one. */
  'seated-sip': {
    free: true,
    seconds: 5.2,
    loop: true,
    breath: { degrees: 2, seconds: 2.6 },
    keys: [
      k(0, SEATED, R_CAN_CHEST),
      k(0.7, SEATED, R_CAN_CHEST, { head: { x: 4, y: 8 } }),
      k(1.4, SEATED, R_CAN_MOUTH, { head: { x: -4 } }),
      k(1.9, SEATED, R_CAN_MOUTH, { head: { x: -16 }, neck: { x: -6 }, spine: { x: -4 } }),
      k(2.7, SEATED, R_CAN_MOUTH, { head: { x: -18 }, neck: { x: -6 }, spine: { x: -4 } }),
      k(3.2, SEATED, R_CAN_MOUTH, { head: { x: -2 } }),
      k(3.8, SEATED, R_CAN_CHEST, { head: { x: 2, y: -10 } }),
      k(5.2, SEATED, R_CAN_CHEST),
    ],
  },
  /* Head down to a phone: a thumb scrolling, a little smile now and then. */
  'seated-phone': {
    free: true,
    seconds: 3.4,
    loop: true,
    breath: { degrees: 1.6, seconds: 3.4 },
    keys: [
      k(0, SEATED, R_PHONE_LOW),
      k(0.5, SEATED, R_PHONE_LOW, { rHand: { x: -30 } }),
      k(0.9, SEATED, R_PHONE_LOW),
      k(1.6, SEATED, R_PHONE_LOW, { head: { x: 14, y: 6 } }),
      k(2.2, SEATED, R_PHONE_LOW, { rHand: { x: -32 } }),
      k(2.6, SEATED, R_PHONE_LOW),
      k(3.4, SEATED, R_PHONE_LOW),
    ],
  },
  /* Asleep upright: chin on the chest, a slow breath, one jerk awake. */
  'seated-doze': {
    free: true,
    seconds: 7,
    loop: true,
    breath: { degrees: 3.5, seconds: 3.5 },
    keys: [
      k(0, SEATED, { neck: { x: 18 }, head: { x: 24, z: 8 }, spine: { x: 6, z: 3 } }),
      k(3.2, SEATED, { neck: { x: 20 }, head: { x: 30, z: 10 }, spine: { x: 8, z: 4 } }),
      k(4.6, SEATED, { neck: { x: 22 }, head: { x: 34, z: 12 }, spine: { x: 9, z: 4 } }),
      k(4.85, SEATED, { neck: { x: 2 }, head: { x: -4, z: 2 }, spine: { x: 0 } }),
      k(5.5, SEATED, { neck: { x: 8 }, head: { x: 10, z: 4 }, spine: { x: 3, z: 2 } }),
      k(7, SEATED, { neck: { x: 18 }, head: { x: 24, z: 8 }, spine: { x: 6, z: 3 } }),
    ],
  },
  /* The belt: find both halves at the hips, bring them over the lap, click, a pat. */
  'seat-belt': {
    free: true,
    seconds: 2.6,
    loop: false,
    keys: [
      k(0, SEATED),
      k(0.5, SEATED, BELT_FIND),
      k(1.1, SEATED, BELT_FIND, { lFore: { dir: [0.05, -0.85, 0.52] } }),
      k(1.6, SEATED, BELT_JOIN),
      k(1.85, SEATED, BELT_JOIN, { spine: { x: 14 }, head: { x: 28 } }),
      k(2.2, SEATED, BELT_JOIN, { lFore: { dir: [-0.4, -0.4, 0.82] }, head: { x: 12 } }),
      k(2.6, SEATED, { head: { x: 4 } }),
    ],
  },
  /* The belt undone: the clip pressed, the halves let go to the sides. */
  'seat-unbelt': {
    free: true,
    seconds: 1.6,
    loop: false,
    keys: [
      k(0, SEATED),
      k(0.4, SEATED, BELT_JOIN),
      k(0.7, SEATED, BELT_JOIN, { rFore: { dir: [0.6, -0.4, 0.7] } }),
      k(1.1, SEATED, BELT_FIND),
      k(1.6, SEATED, { head: { x: -2 } }),
    ],
  },
};

/** The face each seated clip wears when nobody asks for one. */
export const TRAVEL_CLIP_FACES: Partial<
  Readonly<Record<TravelClip, readonly { readonly at: number; readonly expression: Expression }[]>>
> = {
  'seated-talk': [{ at: 0, expression: 'happy' }],
  'seated-listen': [
    { at: 0, expression: 'neutral' },
    { at: 2.7, expression: 'happy' },
  ],
  'seated-argue': [{ at: 0, expression: 'angry' }],
  'seated-sip': [
    { at: 0, expression: 'neutral' },
    { at: 2.0, expression: 'happy' },
    { at: 3.6, expression: 'neutral' },
  ],
  'seated-phone': [
    { at: 0, expression: 'neutral' },
    { at: 1.6, expression: 'smug' },
    { at: 2.6, expression: 'neutral' },
  ],
  'seated-doze': [
    { at: 0, expression: 'asleep' },
    { at: 4.8, expression: 'surprised' },
    { at: 5.6, expression: 'sleepy' },
    { at: 6.5, expression: 'asleep' },
  ],
};
