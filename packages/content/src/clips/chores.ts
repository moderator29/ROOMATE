/**
 * The chore clips: the body doing real physical work (the founder,
 * 16 December: "character bending down to pick stuffs, characters cleaning
 * ground and it actually moving"). Bending to pick something up, sweeping,
 * the dustpan, wiping, folding, carrying the basket, watering, shaking out
 * the rug and scrubbing a pot, plus the three the comedy needs: the broom
 * played as a guitar, the basket squat and the sock held at arm's length.
 *
 * Written against the same conventions as `keys.ts` (read its header): +x is
 * his left, `dir` aims a part in his own frame, thighs lift on negative x and
 * shins bend on positive x. None of these is `free`, so every one is
 * grounded as it is built: a squat lowers the hips until the feet are on the
 * floor, whatever the knees do.
 *
 * What each clip has in its paws (the broom, the dustpan, the cloth) is in
 * `handTools.ts`; which interaction plays which clip is in `bodyWork.ts`.
 */

import type { CHORE_CLIP_NAMES } from './authored.js';
import type { AuthoredClipDef, KeyPose } from './keys.js';
import type { Expression } from '../face/expressions.js';
import { STAND, k } from './kit.js';
import { broom, passing, stride } from './acting.js';

export type ChoreClip = (typeof CHORE_CLIP_NAMES)[number];

/** Knees bent into a squat: `depth` 1 is a full crouch, the heels down. */
function squat(depth: number): KeyPose {
  return {
    lThigh: { x: -78 * depth, z: 8 * depth },
    rThigh: { x: -78 * depth, z: -8 * depth },
    lShin: { x: 104 * depth },
    rShin: { x: 104 * depth },
    lFoot: { x: -26 * depth },
    rFoot: { x: -26 * depth },
  };
}

/** Bent over at the waist and the chest, looking down at the floor in front. */
function bentOver(amount: number): KeyPose {
  return {
    spine: { x: 30 * amount },
    chest: { x: 14 * amount },
    neck: { x: 4 * amount },
    head: { x: -6 * amount },
  };
}

/** The right paw reaching down to the floor just in front of his toes. */
const R_REACH_FLOOR: KeyPose = {
  rArm: { dir: [-0.12, -0.86, 0.5] },
  rFore: { dir: [-0.04, -0.9, 0.42] },
  rHand: { x: 10 },
};

/** The left paw braced on the left knee. */
const L_ON_KNEE: KeyPose = {
  lArm: { dir: [0.28, -0.62, 0.73] },
  lFore: { dir: [0.05, -0.86, 0.5] },
};

/** Both paws holding something wide at the hips: a basket, a pile of washing. */
const BOTH_AT_HIPS: KeyPose = {
  lArm: { dir: [0.42, -0.84, 0.34] },
  rArm: { dir: [-0.42, -0.84, 0.34] },
  lFore: { dir: [-0.1, -0.2, 0.97] },
  rFore: { dir: [0.1, -0.2, 0.97] },
  lHand: { z: 20 },
  rHand: { z: -20 },
};

/** Both paws in front of the chest: the rug's corners, the basket held up. */
const BOTH_AT_CHEST: KeyPose = {
  lArm: { dir: [0.3, -0.52, 0.8] },
  rArm: { dir: [-0.3, -0.52, 0.8] },
  lFore: { dir: [-0.2, 0.25, 0.95] },
  rFore: { dir: [0.2, 0.25, 0.95] },
};

/** Paws at a counter's height in front of him, for folding and wiping. */
function atCounter(rightAhead: number, rightAcross: number): KeyPose {
  return {
    rArm: { dir: [-0.22 + rightAcross * 0.3, -0.6, 0.77] },
    rFore: { dir: [0.18 + rightAcross * 0.5, -0.32, 0.85 + rightAhead * 0.1] },
    rHand: { x: 24 },
  };
}

/** A sweep along the floor: bent lower than the town sweeper, a step into it. */
function sweepStroke(side: 1 | -1): KeyPose {
  const base = broom(side);
  return {
    ...base,
    spine: { x: 22, y: 18 * side },
    chest: { x: 6, y: 6 * side },
    head: { x: 10, y: -12 * side },
    lArm: { dir: [0.05 - 0.18 * side, -0.4, 0.9] },
    rArm: { dir: [-0.28 - 0.22 * side, -0.82, 0.5] },
    rFore: { dir: [-0.08 - 0.3 * side, -0.85, 0.5] },
    lThigh: { x: side === 1 ? -14 : 6 },
    rThigh: { x: side === 1 ? 6 : -14 },
    lShin: { x: side === 1 ? 16 : 6 },
    rShin: { x: side === 1 ? 6 : 16 },
    at: [0.02 * side, 0, 0.01],
  };
}

export const CHORE_CLIP_DEFS: Readonly<Record<ChoreClip, AuthoredClipDef>> = {
  /*
   * Bend down and pick it up: squat, reach, take it, stand up with it held at
   * the waist. Plays once and holds the last frame, so he stands holding the
   * thing until the action ends. The thing is in his paw from 0.95 s
   * (`HAND_TOOLS`), the moment the paw closes on the floor.
   */
  'pick-up': {
    seconds: 2.4,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.55, STAND, squat(0.82), bentOver(1.25), L_ON_KNEE, R_REACH_FLOOR, { head: { x: -2 } }),
      /* Down: knees and hips folded, the back well over, the paw flat on the floor at the sock. */
      k(0.95, STAND, squat(0.95), bentOver(1.45), L_ON_KNEE, {
        rArm: { dir: [-0.06, -0.97, 0.24] },
        rFore: { dir: [-0.02, -0.99, 0.1] },
        rHand: { x: 42 },
        head: { x: -6 },
      }),
      k(1.25, STAND, squat(0.9), bentOver(1.35), L_ON_KNEE, {
        rArm: { dir: [-0.07, -0.95, 0.3] },
        rFore: { dir: [-0.03, -0.96, 0.27] },
        rHand: { x: 36 },
        head: { x: -4 },
      }),
      k(1.85, STAND, squat(0.12), bentOver(0.2), {
        rArm: { dir: [-0.22, -0.74, 0.64] },
        rFore: { dir: [0.2, 0.05, 0.98] },
        rHand: { x: 20 },
        head: { x: 10 },
      }),
      k(2.4, STAND, {
        spine: { x: 4 },
        head: { x: 12 },
        rArm: { dir: [-0.24, -0.8, 0.55] },
        rFore: { dir: [0.28, 0.1, 0.95] },
        rHand: { x: 16 },
      }),
    ],
  },
  /* Sweeping the floor: the broom pulled across in long strokes, the weight going with it. */
  'sweep-floor': {
    seconds: 1.4,
    loop: true,
    keys: [
      k(0, STAND, sweepStroke(1)),
      k(0.7, STAND, sweepStroke(-1)),
      k(1.4, STAND, sweepStroke(1)),
    ],
  },
  /*
   * The dustpan: crouched, the pan held flat on the floor with the left paw,
   * the brush in the right flicking the pile into it.
   */
  dustpan: {
    seconds: 1.2,
    loop: true,
    keys: [0, 0.3, 0.6, 0.9, 1.2].map((t, i) =>
      k(t, STAND, squat(0.85), bentOver(0.9), {
        head: { x: 10 },
        lArm: { dir: [0.18, -0.82, 0.55] },
        lFore: { dir: [-0.1, -0.92, 0.38] },
        rArm: { dir: [-0.2 - (i % 2 === 0 ? 0.12 : 0), -0.84, 0.5] },
        rFore: { dir: [i % 2 === 0 ? -0.35 : 0.12, -0.88, 0.32] },
        rHand: { x: i % 2 === 0 ? 20 : -6 },
      }),
    ),
  },
  /* Wiping a counter: the cloth goes round in circles, the other paw braced on the top. */
  'wipe-counter': {
    seconds: 1.6,
    loop: true,
    keys: [0, 0.4, 0.8, 1.2, 1.6].map((t, i) => {
      const angle = (i / 4) * Math.PI * 2;
      return k(
        t,
        STAND,
        {
          spine: { x: 20, y: 6 * Math.sin(angle) },
          head: { x: 8 },
          lArm: { dir: [0.36, -0.62, 0.7] },
          lFore: { dir: [-0.1, -0.45, 0.89] },
          lHand: { x: 30 },
        },
        atCounter(Math.cos(angle), Math.sin(angle)),
      );
    }),
  },
  /* Folding washing: paws apart holding a shirt, in together to fold it, a pat flat. */
  'fold-laundry': {
    seconds: 2,
    loop: true,
    keys: [
      k(0, STAND, BOTH_AT_CHEST, { spine: { x: 12 }, head: { x: 10 } }),
      k(0.6, STAND, {
        spine: { x: 10 },
        head: { x: 8 },
        lArm: { dir: [0.62, -0.42, 0.66] },
        rArm: { dir: [-0.62, -0.42, 0.66] },
        lFore: { dir: [0.3, 0.1, 0.95] },
        rFore: { dir: [-0.3, 0.1, 0.95] },
      }),
      k(1.1, STAND, {
        spine: { x: 16 },
        head: { x: 12 },
        lArm: { dir: [0.24, -0.66, 0.71] },
        rArm: { dir: [-0.24, -0.66, 0.71] },
        lFore: { dir: [-0.32, -0.2, 0.93] },
        rFore: { dir: [0.32, -0.2, 0.93] },
      }),
      k(1.5, STAND, {
        spine: { x: 22 },
        head: { x: 14 },
        lArm: { dir: [0.2, -0.75, 0.63] },
        rArm: { dir: [-0.2, -0.75, 0.63] },
        lFore: { dir: [-0.2, -0.6, 0.77] },
        rFore: { dir: [0.2, -0.6, 0.77] },
        lHand: { x: 30 },
        rHand: { x: 30 },
      }),
      k(2, STAND, BOTH_AT_CHEST, { spine: { x: 12 }, head: { x: 10 } }),
    ],
  },
  /* Carrying the laundry basket: both paws on the rim at the hips, walking. */
  'carry-basket': {
    seconds: 1.1,
    loop: true,
    moving: true,
    paceShareOfWalk: 0.85,
    keys: [0, 0.275, 0.55, 0.825, 1.1].map((t, i) =>
      k(
        t,
        STAND,
        BOTH_AT_HIPS,
        i % 2 === 0 ? stride(i % 4 === 0 ? 1 : -1, 0.85) : passing(i % 4 === 1 ? -1 : 1),
        {
          spine: { x: -4, y: i % 2 === 0 ? (i % 4 === 0 ? -4 : 4) : 0 },
          head: { x: 4 },
          at: [0, i % 2 === 0 ? -0.008 : 0.004, 0],
        },
      ),
    ),
  },
  /* Watering a plant: the can tipped from the right paw, a lean in, and a check on it. */
  'water-plant': {
    seconds: 3,
    loop: true,
    keys: [
      k(0, STAND, {
        spine: { x: 8 },
        head: { x: 14 },
        rArm: { dir: [-0.35, -0.6, 0.72] },
        rFore: { dir: [-0.05, -0.1, 0.99] },
        lArm: { dir: [0.4, -0.85, 0.32] },
      }),
      k(0.8, STAND, {
        spine: { x: 16, y: -6 },
        head: { x: 22 },
        rArm: { dir: [-0.3, -0.46, 0.84] },
        rFore: { dir: [-0.05, -0.35, 0.94] },
        rHand: { x: 40 },
        lArm: { dir: [0.4, -0.85, 0.32] },
      }),
      k(2.2, STAND, {
        spine: { x: 18, y: -4 },
        head: { x: 24, z: 6 },
        rArm: { dir: [-0.3, -0.46, 0.84] },
        rFore: { dir: [-0.05, -0.38, 0.93] },
        rHand: { x: 44 },
        lArm: { dir: [0.4, -0.85, 0.32] },
      }),
      k(3, STAND, {
        spine: { x: 8 },
        head: { x: 14 },
        rArm: { dir: [-0.35, -0.6, 0.72] },
        rFore: { dir: [-0.05, -0.1, 0.99] },
        lArm: { dir: [0.4, -0.85, 0.32] },
      }),
    ],
  },
  /* Shaking out the rug: held up by two corners, snapped down, and again. */
  'shake-rug': {
    seconds: 1.2,
    loop: true,
    keys: [
      k(0, STAND, BOTH_AT_CHEST, { spine: { x: -6 }, head: { x: -4 } }),
      k(0.35, STAND, {
        spine: { x: -10 },
        head: { x: -8 },
        lArm: { dir: [0.3, 0.1, 0.95] },
        rArm: { dir: [-0.3, 0.1, 0.95] },
        lFore: { dir: [-0.2, 0.6, 0.77] },
        rFore: { dir: [0.2, 0.6, 0.77] },
      }),
      k(0.6, STAND, {
        spine: { x: 18 },
        head: { x: 8 },
        lArm: { dir: [0.3, -0.7, 0.65] },
        rArm: { dir: [-0.3, -0.7, 0.65] },
        lFore: { dir: [-0.15, -0.3, 0.94] },
        rFore: { dir: [0.15, -0.3, 0.94] },
        lThigh: { x: -10 },
        rThigh: { x: -10 },
        lShin: { x: 18 },
        rShin: { x: 18 },
      }),
      k(1.2, STAND, BOTH_AT_CHEST, { spine: { x: -6 }, head: { x: -4 } }),
    ],
  },
  /* Scrubbing a pot: held against the belly in the left paw, the right going round inside it. */
  'scrub-pot': {
    seconds: 1,
    loop: true,
    keys: [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
      const angle = (i / 4) * Math.PI * 2;
      return k(t, STAND, {
        spine: { x: 14, y: 4 * Math.cos(angle) },
        head: { x: 20 },
        lArm: { dir: [0.3, -0.78, 0.55] },
        lFore: { dir: [-0.72, -0.05, 0.69] },
        rArm: { dir: [-0.18 + 0.06 * Math.cos(angle), -0.7, 0.69] },
        rFore: { dir: [0.5 + 0.12 * Math.sin(angle), -0.3, 0.81] },
        rHand: { x: 20 },
      });
    }),
  },
  /*
   * The broom as a guitar: leant back, the handle across him, the left paw up
   * the neck and the right strumming at the bristles. The head nods on the beat.
   */
  'broom-guitar': {
    seconds: 1,
    loop: true,
    keys: [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
      const down = i % 2 === 1;
      return k(t, STAND, {
        spine: { x: -12, y: 8 },
        chest: { x: -4 },
        head: { x: down ? 14 : -8, z: down ? 6 : -4 },
        lArm: { dir: [0.75, -0.05, 0.66] },
        lFore: { dir: [0.35, 0.45, 0.82] },
        lHand: { x: -20 },
        rArm: { dir: [-0.38, -0.72, 0.58] },
        rFore: { dir: [0.62, down ? -0.55 : -0.05, 0.56] },
        rHand: { x: down ? 30 : -10 },
        lThigh: { x: down ? -6 : 0, z: 6 },
        rThigh: { x: 0, z: -8 },
        lShin: { x: down ? 12 : 4 },
        at: [0, down ? -0.01 : 0, 0],
      });
    }),
  },
  /* Leg day with the laundry: the basket held at the chest, squat down, drive up. */
  'basket-squat': {
    seconds: 1.8,
    loop: true,
    keys: [
      k(0, STAND, BOTH_AT_CHEST, { spine: { x: 2 }, head: { x: -6 } }),
      k(0.8, STAND, BOTH_AT_CHEST, squat(0.95), {
        spine: { x: 24 },
        chest: { x: -6 },
        head: { x: -18 },
      }),
      k(1.05, STAND, BOTH_AT_CHEST, squat(0.95), {
        spine: { x: 24 },
        chest: { x: -6 },
        head: { x: -18 },
      }),
      k(1.8, STAND, BOTH_AT_CHEST, { spine: { x: 2 }, head: { x: -6 } }),
    ],
  },
  /* A sock held up at arm's length by one toe, the head pulled back from it. */
  'sock-sniff': {
    seconds: 2.6,
    loop: false,
    keys: [
      k(0, STAND, {
        rArm: { dir: [-0.24, -0.8, 0.55] },
        rFore: { dir: [0.28, 0.1, 0.95] },
      }),
      k(0.6, STAND, {
        spine: { x: 6 },
        head: { x: 14 },
        rArm: { dir: [-0.2, -0.3, 0.93] },
        rFore: { dir: [0.3, 0.62, 0.73] },
        rHand: { x: -20 },
      }),
      k(1.2, STAND, {
        spine: { x: 4 },
        head: { x: 20, y: -4 },
        rArm: { dir: [-0.2, -0.24, 0.95] },
        rFore: { dir: [0.4, 0.78, 0.48] },
        rHand: { x: -20 },
      }),
      k(1.6, STAND, {
        spine: { x: -12, y: 10 },
        neck: { x: -8 },
        head: { x: -12, y: 22, z: -8 },
        rArm: { dir: [-0.55, 0.05, 0.84] },
        rFore: { dir: [-0.3, 0.15, 0.94] },
        rHand: { x: -10 },
        lArm: { dir: [0.75, -0.3, 0.58] },
        lFore: { dir: [0.4, 0.6, 0.7] },
      }),
      k(2.6, STAND, {
        spine: { x: -10, y: 12 },
        neck: { x: -6 },
        head: { x: -10, y: 24, z: -8 },
        rArm: { dir: [-0.62, 0.02, 0.79] },
        rFore: { dir: [-0.35, 0.1, 0.93] },
        rHand: { x: -10 },
        lArm: { dir: [0.75, -0.3, 0.58] },
        lFore: { dir: [0.4, 0.6, 0.7] },
      }),
    ],
  },
  /*
   * Plugging something in: down on one knee at the skirting, the plug pushed
   * home with the right paw, a little shove, and back up. Plays once and
   * holds standing.
   */
  'plug-in': {
    seconds: 2.6,
    loop: false,
    keys: [
      k(0, STAND, {
        rArm: { dir: [-0.24, -0.8, 0.55] },
        rFore: { dir: [0.2, -0.2, 0.96] },
      }),
      k(0.7, STAND, squat(0.8), bentOver(0.9), L_ON_KNEE, {
        head: { x: 8 },
        rArm: { dir: [-0.15, -0.72, 0.68] },
        rFore: { dir: [-0.05, -0.7, 0.71] },
      }),
      k(1.15, STAND, squat(0.85), bentOver(1), L_ON_KNEE, {
        head: { x: 10 },
        rArm: { dir: [-0.1, -0.6, 0.79] },
        rFore: { dir: [-0.02, -0.55, 0.84] },
        rHand: { x: -10 },
      }),
      k(1.35, STAND, squat(0.85), bentOver(1.05), L_ON_KNEE, {
        head: { x: 10 },
        rArm: { dir: [-0.1, -0.56, 0.82] },
        rFore: { dir: [-0.02, -0.5, 0.87] },
        rHand: { x: -14 },
      }),
      k(2.0, STAND, squat(0.2), bentOver(0.2)),
      k(2.6, STAND),
    ],
  },
  /*
   * A remote aimed at something on the wall: the arm comes up straight, the
   * thumb presses twice, and he waits for it to work.
   */
  'press-remote': {
    seconds: 1.8,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.45, STAND, {
        spine: { x: -2 },
        head: { x: -10 },
        rArm: { dir: [-0.12, 0.35, 0.93] },
        rFore: { dir: [-0.05, 0.42, 0.9] },
        rHand: { x: 10 },
      }),
      k(0.7, STAND, {
        spine: { x: -2 },
        head: { x: -10 },
        rArm: { dir: [-0.12, 0.33, 0.94] },
        rFore: { dir: [-0.05, 0.38, 0.92] },
        rHand: { x: 22 },
      }),
      k(0.95, STAND, {
        spine: { x: -2 },
        head: { x: -10 },
        rArm: { dir: [-0.12, 0.35, 0.93] },
        rFore: { dir: [-0.05, 0.42, 0.9] },
        rHand: { x: 10 },
      }),
      k(1.8, STAND, {
        spine: { x: -4 },
        head: { x: -12 },
        rArm: { dir: [-0.14, 0.28, 0.95] },
        rFore: { dir: [-0.05, 0.36, 0.93] },
        rHand: { x: 12 },
      }),
    ],
  },
  /* Hiding: crouched low, both paws over the mouth, holding his breath. */
  'crouch-hide': {
    seconds: 3,
    loop: true,
    keys: [0, 1.5, 3].map((t, i) =>
      k(t, STAND, squat(1), {
        spine: { x: 26 },
        chest: { x: 10, y: i === 1 ? 4 : 0 },
        head: { x: -14, y: i === 1 ? 14 : -6 },
        lArm: { dir: [0.26, -0.5, 0.82] },
        rArm: { dir: [-0.26, -0.5, 0.82] },
        lFore: { dir: [-0.5, 0.78, 0.36] },
        rFore: { dir: [0.5, 0.78, 0.36] },
        lHand: { x: -10 },
        rHand: { x: -10 },
      }),
    ),
  },
};

/** The face each chore wears when nobody has asked for one, by seconds into it. */
export const CHORE_CLIP_FACES: Readonly<
  Record<ChoreClip, readonly { readonly at: number; readonly expression: Expression }[]>
> = {
  'pick-up': [{ at: 0, expression: 'neutral' }],
  'sweep-floor': [{ at: 0, expression: 'neutral' }],
  dustpan: [{ at: 0, expression: 'neutral' }],
  'wipe-counter': [{ at: 0, expression: 'neutral' }],
  'fold-laundry': [{ at: 0, expression: 'neutral' }],
  'carry-basket': [{ at: 0, expression: 'neutral' }],
  'water-plant': [{ at: 0, expression: 'happy' }],
  'shake-rug': [{ at: 0, expression: 'frustrated' }],
  'scrub-pot': [{ at: 0, expression: 'frustrated' }],
  'broom-guitar': [{ at: 0, expression: 'happy' }],
  'basket-squat': [{ at: 0, expression: 'smug' }],
  'sock-sniff': [
    { at: 0, expression: 'neutral' },
    { at: 1.1, expression: 'surprised' },
    { at: 1.6, expression: 'frustrated' },
  ],
  'crouch-hide': [{ at: 0, expression: 'guilty' }],
  'plug-in': [{ at: 0, expression: 'neutral' }],
  'press-remote': [
    { at: 0, expression: 'neutral' },
    { at: 1.0, expression: 'smug' },
  ],
};
