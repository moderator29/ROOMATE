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
import { CAR_FRONT, CAR_REAR, SEATED } from './acting.js';
import { STAND, k } from './kit.js';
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

/**
 * The can at the mouth: the shoulder rolled forward (a raccoon's arm is
 * short under a big head), elbow out, forearm up, the paw turned so the
 * can's rim tips back to his lips. The arm is fitted to each
 * body's own mouth as the clip is built (`rPawToMouth`).
 */
const R_CAN_MOUTH: KeyPose = {
  rShoulder: { dir: [-0.56, 0.55, 0.62] },
  rArm: { dir: [0.2, 0.0, 0.98] },
  rFore: { dir: [0.2, 0.8, 0.55] },
  rHand: { x: -50, z: -35 },
  rPawToMouth: 1,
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

/** The belt: find both halves at the hips, bring them over the lap, click, a pat. */
function belt(base: KeyPose): AuthoredClipDef {
  return {
    free: true,
    seat: true,
    seconds: 2.6,
    loop: false,
    keys: [
      k(0, base),
      k(0.5, base, BELT_FIND),
      k(1.1, base, BELT_FIND, { lFore: { dir: [0.05, -0.85, 0.52] } }),
      k(1.6, base, BELT_JOIN),
      k(1.85, base, BELT_JOIN, { spine: { x: 14 }, head: { x: 28 } }),
      k(2.2, base, BELT_JOIN, { lFore: { dir: [-0.4, -0.4, 0.82] }, head: { x: 12 } }),
      k(2.6, base, { head: { x: 4 } }),
    ],
  };
}

/** The belt undone: the clip pressed, the halves let go to the sides. */
function unbelt(base: KeyPose): AuthoredClipDef {
  return {
    free: true,
    seat: true,
    seconds: 1.6,
    loop: false,
    keys: [
      k(0, base),
      k(0.4, base, BELT_JOIN),
      k(0.7, base, BELT_JOIN, { rFore: { dir: [0.6, -0.4, 0.7] } }),
      k(1.1, base, BELT_FIND),
      k(1.6, base, { head: { x: -2 } }),
    ],
  };
}

/** A paw off the lap, pointing something out ahead. */
const POINT_AHEAD: KeyPose = {
  rArm: { dir: [-0.16, -0.5, 0.85] },
  rFore: { dir: [0.1, 0.42, 0.9] },
  rHand: { x: 4 },
};
/** Paws brought together over the lap. */
const PAWS_MET: KeyPose = {
  lArm: { dir: [0.16, -0.84, 0.52] },
  rArm: { dir: [-0.16, -0.84, 0.52] },
  lFore: { dir: [-0.42, -0.2, 0.88] },
  rFore: { dir: [0.42, -0.2, 0.88] },
};
/** A paw lifted off his knee, and patted back down on it. */
const PAT: KeyPose = { lFore: { dir: [0.02, -0.28, 0.96] }, lHand: { x: 12 } };

/**
 * Sat in a car, belted. He looks out of the windows, pats his knee along to
 * something, points a thing out and folds his paws: only his head used to
 * move, and a car full of still paws reads as a car full of dolls.
 */
function carSeated(legs: KeyPose): AuthoredClipDef {
  return {
    free: true,
    seat: true,
    car: true,
    seconds: 12,
    loop: true,
    breath: { degrees: 2.5, seconds: 3 },
    keys: [
      k(0, SEATED, legs),
      k(1.6, SEATED, legs, { head: { x: 2, y: 22 } }),
      k(2.8, SEATED, legs, { head: { x: 4, y: 18 } }),
      k(3.6, SEATED, legs),
      k(3.9, SEATED, legs, PAT, { head: { x: 7 } }),
      k(4.15, SEATED, legs, { head: { x: 3 } }),
      k(4.4, SEATED, legs, PAT, { head: { x: 7 } }),
      k(4.65, SEATED, legs, { head: { x: 3 } }),
      k(4.9, SEATED, legs, PAT, { head: { x: 7 } }),
      k(5.15, SEATED, legs),
      k(6.2, SEATED, legs, { head: { x: -2, y: -16 }, spine: { x: -6, y: -3 } }),
      k(6.7, SEATED, legs, POINT_AHEAD, { head: { x: -2, y: -10 } }),
      k(7.5, SEATED, legs, POINT_AHEAD, { head: { x: 0, y: 14 } }),
      k(8.2, SEATED, legs),
      k(8.9, SEATED, legs, PAWS_MET),
      k(11.2, SEATED, legs, PAWS_MET, { head: { x: 2, y: 14 } }),
      k(12, SEATED, legs),
    ],
  };
}

/** Clips that sit, and what they do. Seconds, keys and loop. */
export const TRAVEL_CLIP_DEFS: Readonly<Record<TravelClip, AuthoredClipDef>> = {
  /* Talking across to the one beside him: easy gestures, a lean in. */
  'seated-talk': {
    free: true,
    seat: true,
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
    seat: true,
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
    seat: true,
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
  /* Lift, snout down to the rim, tip back to swallow, lower, and a breath. */
  'seated-sip': {
    free: true,
    seat: true,
    seconds: 5.2,
    loop: true,
    breath: { degrees: 2, seconds: 2.6 },
    keys: [
      k(0, SEATED, R_CAN_CHEST),
      k(0.7, SEATED, R_CAN_CHEST, { head: { x: 4, y: 8 } }),
      k(1.4, SEATED, R_CAN_MOUTH, { head: { x: 0 } }),
      k(1.9, SEATED, R_CAN_MOUTH, { head: { x: 10 }, neck: { x: 6 } }),
      k(2.7, SEATED, R_CAN_MOUTH, { head: { x: 2 }, neck: { x: 2 }, spine: { x: -2 } }),
      k(3.2, SEATED, R_CAN_MOUTH, { head: { x: 0 } }),
      k(3.8, SEATED, R_CAN_CHEST, { head: { x: 2, y: -10 } }),
      k(5.2, SEATED, R_CAN_CHEST),
    ],
  },
  /* Head down to a phone: a thumb scrolling, a little smile now and then. */
  'seated-phone': {
    free: true,
    seat: true,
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
    seat: true,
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
  'seat-belt': belt(SEATED),
  'seat-unbelt': unbelt(SEATED),
  /* In a car: the same sitting, legs forward into the footwell. */
  'car-seated': carSeated(CAR_FRONT),
  'car-seated-rear': carSeated(CAR_REAR),
  'car-belt': { ...belt({ ...SEATED, ...CAR_FRONT }), car: true },
  'car-belt-rear': { ...belt({ ...SEATED, ...CAR_REAR }), car: true },
  'car-unbelt': { ...unbelt({ ...SEATED, ...CAR_FRONT }), car: true },
  'car-unbelt-rear': { ...unbelt({ ...SEATED, ...CAR_REAR }), car: true },
  /* Out of a car: a leg out, a paw on the frame, up and out, standing. */
  'car-exit': {
    free: true,
    seat: true,
    car: true,
    seconds: 2.0,
    loop: false,
    keys: [
      k(0, SEATED, CAR_FRONT),
      k(0.5, SEATED, CAR_FRONT, {
        spine: { x: 10, y: 18 },
        head: { x: -4, y: 24 },
        lThigh: { x: -80, z: 22 },
        lShin: { x: 40 },
        lArm: { dir: [0.5, 0.1, 0.86] },
        lFore: { dir: [0.2, 0.6, 0.77] },
      }),
      k(1.1, STAND, {
        spine: { x: 24, y: 10 },
        neck: { x: 6 },
        head: { x: -16 },
        lThigh: { x: -40 },
        lShin: { x: 50 },
        rThigh: { x: -64 },
        rShin: { x: 70 },
        lArm: { dir: [0.4, 0.3, 0.86] },
        lFore: { dir: [0.2, 0.6, 0.77] },
        at: [0, -0.1, 0.02],
      }),
      k(1.6, STAND, { spine: { x: 8 }, head: { x: -4 }, at: [0, -0.02, 0] }),
      k(2.0, STAND),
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
