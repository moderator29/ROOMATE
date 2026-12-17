/**
 * The acting clips for the three pitch films and the places they visit
 * (`docs/pitch/THREE-FILMS.md`, Lane C): travelling, the TV line-up, life
 * on the move, and the staff at work. Keyed on the shared rig like every
 * authored clip (`keys.ts` says how a pose reads), so all nineteen raccoons
 * have every one, at no download.
 *
 * Seated clips are `free`: the hips sit where the keys put them, a seat's
 * height below standing, and the scene puts the seat under him.
 */

import type { Expression } from '../face/expressions.js';
import type { ActingClip } from './authored.js';
import { carHipOverFloor } from '../transit/heroCar.js';
import {
  ARMS_UP_V,
  L_HAND_ON_HIP,
  SEAT_HIP_FORWARD_M,
  SEAT_HIP_M,
  SIT_LEGS,
  STAND,
  carLegs,
  hipAt,
  k,
} from './kit.js';
import type { AuthoredClipDef, KeyPose } from './keys.js';

/**
 * Where the hips go to sit on a seat at a raccoon's knee (`SEAT_CUSHION_M`):
 * knees bent square, soles flat on the floor the origin stands on.
 */
const SEAT_AT: KeyPose = { at: hipAt(SEAT_HIP_M) };

/** Sitting back, paws on the knees. */
export const SEATED: KeyPose = {
  ...SIT_LEGS,
  ...SEAT_AT,
  spine: { x: -6 },
  chest: { x: 2 },
  head: { x: 4 },
  lArm: { dir: [0.2, -0.86, 0.46] },
  rArm: { dir: [-0.2, -0.86, 0.46] },
  lFore: { dir: [0.04, -0.55, 0.83] },
  rFore: { dir: [-0.04, -0.55, 0.83] },
  lHand: { x: 30 },
  rHand: { x: 30 },
};

/** Both paws on the wheel at ten to two. */
const WHEEL: KeyPose = {
  lArm: { dir: [0.3, -0.35, 0.89] },
  rArm: { dir: [-0.3, -0.35, 0.89] },
  lFore: { dir: [-0.25, 0.28, 0.93] },
  rFore: { dir: [0.25, 0.28, 0.93] },
  lHand: { x: -10 },
  rHand: { x: -10 },
};

/** The wheel turned: one paw up over the top, the other down. */
function steer(side: 1 | -1): KeyPose {
  return {
    lArm: { dir: [0.3, -0.35 + 0.16 * side, 0.88] },
    rArm: { dir: [-0.3, -0.35 - 0.16 * side, 0.88] },
    lFore: { dir: [-0.25 - 0.12 * side, 0.28 + 0.2 * side, 0.92] },
    rFore: { dir: [0.25 - 0.12 * side, 0.28 - 0.2 * side, 0.92] },
    spine: { x: -4, y: 4 * side },
    head: { x: 2, y: 9 * side },
  };
}

/** Sat in a car's front seat: legs forward into the footwell (`carLegs`). */
export const CAR_FRONT: KeyPose = carLegs(carHipOverFloor('front'));
/** The back seat: a higher cushion, so the knees bend more. */
export const CAR_REAR: KeyPose = carLegs(carHipOverFloor('rear'));

/**
 * How far forward of the plain car seat a driver sits, metres: a raccoon's
 * arms are short, so he perches forward to hold the wheel (`pawGrip`).
 */
const DRIVER_FORWARD_M = 0.14;

const DRIVING: KeyPose = {
  ...CAR_FRONT,
  ...WHEEL,
  spine: { x: -4 },
  head: { x: 2 },
  at: hipAt(carHipOverFloor('front'), SEAT_HIP_FORWARD_M + DRIVER_FORWARD_M),
};

/** A phone held in both paws at the chest, head down to it. */
const PHONE_BOTH: KeyPose = {
  spine: { x: 6 },
  neck: { x: 10 },
  head: { x: 16 },
  lArm: { dir: [0.22, -0.78, 0.58] },
  rArm: { dir: [-0.22, -0.78, 0.58] },
  lFore: { dir: [-0.42, 0.5, 0.76] },
  rFore: { dir: [0.42, 0.5, 0.76] },
};

/** Paws on a handle at waist height in front: a trolley, a counter's keyboard. */
const HANDLE: KeyPose = {
  lArm: { dir: [0.2, -0.62, 0.76] },
  rArm: { dir: [-0.2, -0.62, 0.76] },
  lFore: { dir: [-0.08, -0.18, 0.98] },
  rFore: { dir: [0.08, -0.18, 0.98] },
};

/** A stride at walking height, one side forward: `side` 1 the left leg. */
export function stride(side: 1 | -1, reach = 1): KeyPose {
  const front = { x: -28 * reach };
  const back = { x: 14 * reach };
  return side === 1
    ? {
        lThigh: front,
        lShin: { x: 18 },
        lFoot: { x: -6 },
        rThigh: back,
        rShin: { x: 24 },
        rFoot: { x: 18 },
      }
    : {
        rThigh: front,
        rShin: { x: 18 },
        rFoot: { x: -6 },
        lThigh: back,
        lShin: { x: 24 },
        lFoot: { x: 18 },
      };
}

/** The passing moment: one knee lifted, the other leg under him. */
export function passing(side: 1 | -1): KeyPose {
  return side === 1
    ? { lThigh: { x: -18 }, lShin: { x: 46 }, lFoot: { x: 12 }, rThigh: { x: 0 }, rShin: { x: 6 } }
    : { rThigh: { x: -18 }, rShin: { x: 46 }, rFoot: { x: 12 }, lThigh: { x: 0 }, lShin: { x: 6 } };
}

/** Arms folded high across the chest, right over left. */
const ARMS_FOLDED: KeyPose = {
  lArm: { dir: [0.38, -0.62, 0.68] },
  rArm: { dir: [-0.38, -0.58, 0.72] },
  lFore: { dir: [-0.93, 0.12, 0.34] },
  rFore: { dir: [0.92, 0.22, 0.32] },
  lHand: { z: -10 },
  rHand: { z: 10 },
};

/** Both biceps up: upper arms out level, forearms straight up. */
const DOUBLE_BICEPS: KeyPose = {
  lArm: { dir: [0.97, 0.12, 0.2] },
  rArm: { dir: [-0.97, 0.12, 0.2] },
  lFore: { dir: [0.1, 0.97, 0.2] },
  rFore: { dir: [-0.1, 0.97, 0.2] },
  lHand: { x: -30 },
  rHand: { x: -30 },
};

/** A finger pointed down the lens: the right arm out, the elbow soft. */
const R_POINT_AT_CAMERA: KeyPose = {
  rArm: { dir: [-0.32, 0.02, 0.95] },
  rFore: { dir: [-0.12, 0.12, 0.98] },
  rHand: { z: -8 },
};

/** A broom held across him: left paw high on the handle, right paw low. */
export function broom(side: 1 | -1): KeyPose {
  return {
    spine: { x: 14, y: 12 * side },
    head: { x: 8, y: -6 * side },
    lArm: { dir: [0.05, -0.45, 0.89] },
    lFore: { dir: [-0.45, -0.55, 0.7] },
    rArm: { dir: [-0.3, -0.82, 0.48] },
    rFore: { dir: [-0.05, -0.85, 0.52] },
    at: [0.008 * side, 0, 0],
  };
}

export const ACTING_CLIP_DEFS: Readonly<Record<ActingClip, AuthoredClipDef>> = {
  /* ---- Travel. Getting into a car: duck, a leg in, drop onto the seat, paws to the wheel. */
  'car-enter': {
    free: true,
    seat: true,
    seconds: 2.4,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.45, STAND, {
        spine: { x: 26, y: -10 },
        neck: { x: 6 },
        head: { x: -18 },
        rThigh: { x: -48, z: -8 },
        rShin: { x: 64 },
        rArm: { dir: [-0.4, 0.2, 0.9] },
        rFore: { dir: [-0.2, 0.5, 0.84] },
        at: [0, -0.03, 0],
      }),
      k(1.0, STAND, {
        spine: { x: 22, y: -14 },
        head: { x: -14, y: 6 },
        lThigh: { x: -52 },
        lShin: { x: 60 },
        rThigh: { x: -70 },
        rShin: { x: 72 },
        rArm: { dir: [-0.35, 0.3, 0.88] },
        rFore: { dir: [-0.2, 0.6, 0.77] },
        at: [0, -0.12, -0.02],
      }),
      k(1.6, SEATED, CAR_FRONT, { spine: { x: 2 }, head: { x: -2, y: 8 } }),
      k(2.4, DRIVING),
    ],
  },
  /* Hands on the wheel, small corrections either way, eyes on the road and the mirrors. */
  drive: {
    free: true,
    seat: true,
    seconds: 4.8,
    loop: true,
    breath: { degrees: 1.5, seconds: 4.8 },
    keys: [
      k(0, DRIVING),
      k(1.0, DRIVING, steer(1)),
      k(1.8, DRIVING, { head: { x: 2, y: -4 } }),
      k(2.6, DRIVING, { head: { x: 0, y: 26 } }),
      k(3.2, DRIVING, steer(-1)),
      k(4.0, DRIVING, { head: { x: 3, y: -3 } }),
      k(4.8, DRIVING),
    ],
  },
  /* Sat in a seat, paws on the knees, looking about now and then. */
  seated: {
    free: true,
    seat: true,
    seconds: 6,
    loop: true,
    breath: { degrees: 2.5, seconds: 3 },
    keys: [
      k(0, SEATED),
      k(1.6, SEATED, { head: { x: 2, y: 18 } }),
      k(2.6, SEATED, { head: { x: 4, y: 14 } }),
      k(3.6, SEATED),
      k(4.6, SEATED, { head: { x: -4, y: -12 }, spine: { x: -4, y: -3 } }),
      k(6, SEATED),
    ],
  },
  /* Down a narrow aisle: half side-on, paws tucked in, short careful steps. */
  'aisle-walk': {
    seconds: 1.2,
    loop: true,
    moving: true,
    paceShareOfWalk: 0.55,
    keys: [0, 0.3, 0.6, 0.9, 1.2].map((t, i) =>
      k(t, STAND, i % 2 === 0 ? stride(i % 4 === 0 ? 1 : -1, 0.6) : passing(i % 4 === 1 ? -1 : 1), {
        spine: { x: 6, y: 22 },
        head: { x: -2, y: -18 },
        lArm: { dir: [0.3, -0.7, 0.62] },
        rArm: { dir: [-0.3, -0.7, 0.62] },
        lFore: { dir: [-0.6, 0.35, 0.72] },
        rFore: { dir: [0.6, 0.35, 0.72] },
        at: [0, i % 2 === 0 ? -0.006 : 0.004, 0],
      }),
    ),
  },
  /* From the aisle into the seat: a side-step past the knees, a duck under the bin, down. */
  'seat-slide': {
    free: true,
    seat: true,
    seconds: 2.2,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.4, STAND, {
        spine: { x: 10, y: 30 },
        head: { x: 6, y: -24 },
        lThigh: { z: -16, x: -10 },
        lShin: { x: 18 },
        at: [0.02, -0.01, 0],
      }),
      k(0.8, STAND, {
        spine: { x: 22, y: 18 },
        neck: { x: 8 },
        head: { x: -6, y: -10 },
        rThigh: { z: 10, x: -14 },
        rShin: { x: 20 },
        lArm: { dir: [0.5, -0.3, 0.8] },
        rArm: { dir: [-0.6, -0.4, 0.7] },
        at: [0.05, -0.04, 0],
      }),
      k(1.4, STAND, {
        spine: { x: 18, y: 6 },
        head: { x: -8 },
        lThigh: { x: -60 },
        rThigh: { x: -60 },
        lShin: { x: 64 },
        rShin: { x: 64 },
        lArm: { dir: [0.6, -0.7, 0.4] },
        rArm: { dir: [-0.6, -0.7, 0.4] },
        lFore: { dir: [0.2, -0.9, 0.3] },
        rFore: { dir: [-0.2, -0.9, 0.3] },
        at: [0.03, -0.11, -0.02],
      }),
      k(1.8, SEATED, { spine: { x: -10 }, head: { x: -2 }, at: hipAt(SEAT_HIP_M - 0.006) }),
      k(2.2, SEATED),
    ],
  },

  /* ---- The TV line-up. Each one lands on a pose and holds it for the lower third. */
  'pose-arms-folded': {
    seconds: 1.8,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.5, STAND, ARMS_FOLDED, { spine: { x: -2 }, head: { x: -2 }, at: [0, -0.008, 0] }),
      k(0.9, STAND, ARMS_FOLDED, {
        spine: { x: -6, z: 3 },
        chest: { x: -3 },
        head: { x: -8, z: -4 },
        lThigh: { z: -4 },
        at: [0.01, 0, 0],
      }),
      k(1.8, STAND, ARMS_FOLDED, {
        spine: { x: -5, z: 3 },
        chest: { x: -3 },
        head: { x: -7, z: -5 },
        lThigh: { z: -4 },
        at: [0.01, 0, 0],
      }),
    ],
  },
  /* One slow, sure nod, a paw on the hip. */
  'pose-nod': {
    seconds: 1.8,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.35, STAND, L_HAND_ON_HIP, { head: { x: -8 }, spine: { x: -2, y: 6 } }),
      k(0.7, STAND, L_HAND_ON_HIP, { head: { x: 14 }, neck: { x: 4 }, spine: { x: 0, y: 6 } }),
      k(1.1, STAND, L_HAND_ON_HIP, { head: { x: -6, z: 4 }, spine: { x: -3, y: 6 } }),
      k(1.8, STAND, L_HAND_ON_HIP, { head: { x: -4, z: 5 }, spine: { x: -3, y: 6 } }),
    ],
  },
  /* Double biceps: up into it, two squeezes, hold. */
  'pose-flex': {
    seconds: 2.2,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.45, STAND, DOUBLE_BICEPS, { spine: { x: -4 }, chest: { x: -4 }, at: [0, -0.012, 0] }),
      k(0.8, STAND, DOUBLE_BICEPS, {
        spine: { x: 2 },
        chest: { x: 2 },
        head: { x: 6 },
        lFore: { dir: [0.25, 0.92, 0.3] },
        rFore: { dir: [-0.25, 0.92, 0.3] },
        at: [0, -0.02, 0],
      }),
      k(1.15, STAND, DOUBLE_BICEPS, { spine: { x: -6 }, chest: { x: -5 }, head: { x: -6 } }),
      k(1.5, STAND, DOUBLE_BICEPS, {
        spine: { x: 2 },
        chest: { x: 2 },
        head: { x: 4 },
        lFore: { dir: [0.25, 0.92, 0.3] },
        rFore: { dir: [-0.25, 0.92, 0.3] },
        at: [0, -0.02, 0],
      }),
      k(2.2, STAND, DOUBLE_BICEPS, { spine: { x: -6 }, chest: { x: -5 }, head: { x: -6, z: 4 } }),
    ],
  },
  /* A finger pointed down the lens and a wink: the face winks at 0.55 s (`ACTING_CLIP_FACES`). */
  'pose-wink': {
    seconds: 1.6,
    loop: false,
    keys: [
      k(0, STAND),
      k(0.4, STAND, L_HAND_ON_HIP, R_POINT_AT_CAMERA, {
        spine: { x: 2, y: 8 },
        head: { x: -2, z: 6 },
        at: [0, -0.008, 0.01],
      }),
      k(0.6, STAND, L_HAND_ON_HIP, R_POINT_AT_CAMERA, {
        spine: { x: 4, y: 10 },
        head: { x: 2, z: 10 },
        rHand: { z: -16 },
        at: [0, -0.012, 0.012],
      }),
      k(1.6, STAND, L_HAND_ON_HIP, R_POINT_AT_CAMERA, {
        spine: { x: 2, y: 8 },
        head: { x: 0, z: 9 },
        at: [0, -0.006, 0.01],
      }),
    ],
  },

  /* ---- Life. Thumbs going on a phone held in both paws. */
  'phone-type': {
    seconds: 2.4,
    loop: true,
    keys: [
      k(0, STAND, PHONE_BOTH),
      k(0.3, STAND, PHONE_BOTH, { lHand: { x: -8 } }),
      k(0.6, STAND, PHONE_BOTH, { rHand: { x: -8 } }),
      k(0.9, STAND, PHONE_BOTH, { lHand: { x: -6 }, head: { x: 14, y: 3 } }),
      k(1.2, STAND, PHONE_BOTH, { rHand: { x: -8 } }),
      k(1.5, STAND, PHONE_BOTH, { lHand: { x: -8 } }),
      k(1.8, STAND, PHONE_BOTH, { head: { x: 18, y: -2 } }),
      k(2.1, STAND, PHONE_BOTH, { rHand: { x: -6 } }),
      k(2.4, STAND, PHONE_BOTH),
    ],
  },
  /* Leaning into a trolley handle at a walk. */
  'trolley-push': {
    seconds: 1.1,
    loop: true,
    moving: true,
    paceShareOfWalk: 0.8,
    keys: [0, 0.275, 0.55, 0.825, 1.1].map((t, i) =>
      k(
        t,
        STAND,
        HANDLE,
        i % 2 === 0 ? stride(i % 4 === 0 ? 1 : -1) : passing(i % 4 === 1 ? -1 : 1),
        {
          spine: { x: 14, y: i % 2 === 0 ? (i % 4 === 0 ? -3 : 3) : 0 },
          head: { x: -10 },
          at: [0, i % 2 === 0 ? -0.008 : 0.004, 0],
        },
      ),
    ),
  },
  /* A groove on the beat: bounce, hips side to side, fists pumping low. 120 beats a minute. */
  'dance-groove': {
    seconds: 1,
    loop: true,
    keys: [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
      const side = i % 4 < 2 ? 1 : -1;
      const down = i % 2 === 1;
      return k(t, STAND, {
        spine: { x: 6, z: 6 * side },
        head: { x: down ? 8 : -4, z: -4 * side },
        lArm: { z: -58, x: down ? -34 : -18 },
        rArm: { z: 58, x: down ? -18 : -34 },
        lFore: { y: down ? -92 : -70 },
        rFore: { y: down ? 70 : 92 },
        lThigh: { x: down ? -12 : -4 },
        rThigh: { x: down ? -12 : -4 },
        lShin: { x: down ? 22 : 8 },
        rShin: { x: down ? 22 : 8 },
        at: [0.012 * side, down ? -0.02 : 0, 0],
      });
    }),
  },
  /* Arms up, swaying, a fist pump on the drop. */
  'dance-party': {
    seconds: 2,
    loop: true,
    keys: [0, 0.5, 1, 1.5, 2].map((t, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const pump = i === 3;
      return k(t, STAND, ARMS_UP_V, {
        spine: { x: -4, z: 8 * side },
        head: { x: -10, z: -6 * side },
        lArm: { z: 52 + 8 * side, x: -12 },
        rArm: { z: -52 + 8 * side, x: pump ? -40 : -12 },
        rFore: pump ? { y: 80 } : { y: 10 },
        lFore: { y: -10 },
        lThigh: { x: -8 },
        rThigh: { x: -8 },
        lShin: { x: 14 },
        rShin: { x: 14 },
        at: [0.014 * side, pump ? -0.024 : -0.01, 0],
      });
    }),
  },

  /* ---- Staff at work. Check-in: typing at the counter, a glance up at the passenger. */
  'desk-type': {
    seconds: 3.2,
    loop: true,
    keys: [
      k(0, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 } }),
      k(0.25, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 }, lHand: { x: 12 } }),
      k(0.5, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 }, rHand: { x: 12 } }),
      k(0.75, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 }, lHand: { x: 10 } }),
      k(1.0, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 }, rHand: { x: 12 } }),
      k(1.5, STAND, HANDLE, { spine: { x: 6 }, head: { x: -6, y: 4 } }),
      k(2.2, STAND, HANDLE, { spine: { x: 6 }, head: { x: -4, y: 2 } }),
      k(2.6, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 }, rHand: { x: 12 } }),
      k(2.9, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 }, lHand: { x: 12 } }),
      k(3.2, STAND, HANDLE, { spine: { x: 10 }, head: { x: 14 } }),
    ],
  },
  /* Security: a wand swept from the shoulders to the knees, then back up. */
  'wand-scan': {
    seconds: 3,
    loop: true,
    keys: [
      k(0, STAND, L_HAND_ON_HIP, {
        rArm: { dir: [-0.05, -0.05, 1] },
        rFore: { dir: [0.05, 0.1, 0.99] },
        head: { x: 2 },
      }),
      k(1.1, STAND, L_HAND_ON_HIP, {
        spine: { x: 24 },
        head: { x: 10 },
        rArm: { dir: [-0.05, -0.62, 0.78] },
        rFore: { dir: [0.05, -0.55, 0.83] },
        lThigh: { x: -10 },
        lShin: { x: 18 },
        rThigh: { x: -10 },
        rShin: { x: 18 },
        at: [0, -0.02, 0],
      }),
      k(1.5, STAND, L_HAND_ON_HIP, {
        spine: { x: 24, y: 6 },
        head: { x: 10, y: -4 },
        rArm: { dir: [-0.25, -0.6, 0.76] },
        rFore: { dir: [-0.15, -0.55, 0.82] },
        lThigh: { x: -10 },
        lShin: { x: 18 },
        rThigh: { x: -10 },
        rShin: { x: 18 },
        at: [0, -0.02, 0],
      }),
      k(2.5, STAND, L_HAND_ON_HIP, {
        spine: { x: 6 },
        head: { x: -2 },
        rArm: { dir: [0.15, -0.1, 0.98] },
        rFore: { dir: [0.2, 0.05, 0.98] },
      }),
      k(3, STAND, L_HAND_ON_HIP, {
        rArm: { dir: [-0.05, -0.05, 1] },
        rFore: { dir: [0.05, 0.1, 0.99] },
        head: { x: 2 },
      }),
    ],
  },
  /*
   * A button pressed: the paw comes up and forward to it, the finger goes
   * in with a little lean of the body behind it, holds, and comes back.
   */
  'press-button': {
    seconds: 1,
    loop: false,
    keys: [
      k(0, STAND, L_HAND_ON_HIP, { head: { x: 4 } }),
      k(0.4, STAND, L_HAND_ON_HIP, {
        spine: { x: 6 },
        head: { x: 8, y: -4 },
        rArm: { dir: [-0.12, -0.2, 0.97] },
        rFore: { dir: [-0.05, 0.12, 0.99] },
        rHand: { x: -8 },
      }),
      k(0.5, STAND, L_HAND_ON_HIP, {
        spine: { x: 10 },
        head: { x: 10, y: -4 },
        rArm: { dir: [-0.1, -0.12, 0.99] },
        rFore: { dir: [-0.04, 0.16, 0.99] },
        rHand: { x: -14 },
        at: [0, 0, 0.03],
      }),
      k(0.66, STAND, L_HAND_ON_HIP, {
        spine: { x: 7 },
        head: { x: 8, y: -4 },
        rArm: { dir: [-0.12, -0.2, 0.97] },
        rFore: { dir: [-0.05, 0.12, 0.99] },
        rHand: { x: -8 },
      }),
      k(1, STAND, L_HAND_ON_HIP, { head: { x: 4 } }),
    ],
  },
  /*
   * A knock at a door, facing it: the fist comes up to chest height, the
   * forearm swings in and raps three times (the elbow drives it, the body
   * leans in a touch on each rap), then the paw drops and he waits square
   * to the door, hands down, head up. 2.8 s, played once.
   */
  'door-knock': {
    seconds: 2.8,
    loop: false,
    keys: [
      k(0, STAND, { head: { x: 2 } }),
      k(0.35, STAND, {
        spine: { x: 3 },
        head: { x: 2 },
        rArm: { dir: [-0.2, -0.45, 0.87] },
        rFore: { dir: [-0.12, 0.55, 0.83] },
        rHand: { x: -10 },
      }),
      k(0.55, STAND, {
        spine: { x: 7 },
        head: { x: 3 },
        rArm: { dir: [-0.14, -0.3, 0.94] },
        rFore: { dir: [-0.05, 0.1, 0.99] },
        rHand: { x: -14 },
        at: [0, 0, 0.02],
      }),
      k(0.78, STAND, {
        spine: { x: 3 },
        head: { x: 2 },
        rArm: { dir: [-0.2, -0.45, 0.87] },
        rFore: { dir: [-0.12, 0.55, 0.83] },
        rHand: { x: -10 },
      }),
      k(1.02, STAND, {
        spine: { x: 7 },
        head: { x: 3 },
        rArm: { dir: [-0.14, -0.3, 0.94] },
        rFore: { dir: [-0.05, 0.1, 0.99] },
        rHand: { x: -14 },
        at: [0, 0, 0.02],
      }),
      k(1.25, STAND, {
        spine: { x: 3 },
        head: { x: 2 },
        rArm: { dir: [-0.2, -0.45, 0.87] },
        rFore: { dir: [-0.12, 0.55, 0.83] },
        rHand: { x: -10 },
      }),
      k(1.49, STAND, {
        spine: { x: 7 },
        head: { x: 3 },
        rArm: { dir: [-0.14, -0.3, 0.94] },
        rFore: { dir: [-0.05, 0.1, 0.99] },
        rHand: { x: -14 },
        at: [0, 0, 0.02],
      }),
      k(1.85, STAND, {
        spine: { x: 2 },
        head: { x: 2 },
        rArm: { dir: [-0.2, -0.7, 0.68] },
        rFore: { dir: [-0.1, 0.4, 0.9] },
      }),
      k(2.3, STAND, { head: { x: 2 } }),
      k(2.8, STAND, { head: { x: 2 } }),
    ],
  },
  /* Every button on the panel, fast, the paw hopping up the column. */
  'button-mash': {
    seconds: 0.4,
    loop: true,
    keys: [
      k(0, STAND, {
        spine: { x: 8 },
        head: { x: 6, y: -6 },
        rArm: { dir: [-0.12, -0.24, 0.96] },
        rFore: { dir: [-0.05, 0.06, 0.99] },
        lArm: { dir: [0.25, -0.9, 0.3] },
      }),
      k(0.12, STAND, {
        spine: { x: 11 },
        head: { x: 8, y: -6 },
        rArm: { dir: [-0.1, -0.14, 0.98] },
        rFore: { dir: [-0.04, 0.12, 0.99] },
        rHand: { x: -14 },
        lArm: { dir: [0.25, -0.9, 0.3] },
        at: [0, 0, 0.025],
      }),
      k(0.4, STAND, {
        spine: { x: 8 },
        head: { x: 6, y: -6 },
        rArm: { dir: [-0.12, -0.24, 0.96] },
        rFore: { dir: [-0.05, 0.06, 0.99] },
        lArm: { dir: [0.25, -0.9, 0.3] },
      }),
    ],
  },
  /* Sweeping: the broom goes side to side, the weight with it. */
  sweep: {
    seconds: 1.6,
    loop: true,
    keys: [k(0, STAND, broom(1)), k(0.8, STAND, broom(-1)), k(1.6, STAND, broom(1))],
  },
  /* Behind a bar: reach down for a glass, pour, slide it across, wipe the counter. */
  'bar-serve': {
    seconds: 4,
    loop: true,
    keys: [
      k(0, STAND, HANDLE, { spine: { x: 6 }, head: { x: 4 } }),
      k(0.6, STAND, {
        spine: { x: 26, y: 10 },
        head: { x: 6 },
        rArm: { dir: [-0.2, -0.9, 0.38] },
        rFore: { dir: [-0.1, -0.95, 0.3] },
        lArm: { dir: [0.2, -0.7, 0.68] },
        lFore: { dir: [0, -0.3, 0.95] },
      }),
      k(1.3, STAND, {
        spine: { x: 6 },
        head: { x: 10 },
        lArm: { dir: [0.2, -0.65, 0.73] },
        lFore: { dir: [-0.3, 0.1, 0.95] },
        rArm: { dir: [-0.35, -0.2, 0.91] },
        rFore: { dir: [0.2, 0.45, 0.87] },
        rHand: { z: 40 },
      }),
      k(2.0, STAND, {
        spine: { x: 6 },
        head: { x: 10 },
        lArm: { dir: [0.2, -0.65, 0.73] },
        lFore: { dir: [-0.3, 0.1, 0.95] },
        rArm: { dir: [-0.35, -0.2, 0.91] },
        rFore: { dir: [0.25, 0.4, 0.88] },
        rHand: { z: 60 },
      }),
      k(2.6, STAND, {
        spine: { x: 14 },
        head: { x: -4 },
        lArm: { dir: [0.1, -0.3, 0.95] },
        lFore: { dir: [0, -0.15, 0.99] },
        at: [0, 0, 0.012],
      }),
      k(3.2, STAND, HANDLE, { spine: { x: 10, y: -6 }, rArm: { dir: [-0.4, -0.6, 0.69] } }),
      k(3.6, STAND, HANDLE, { spine: { x: 10, y: 6 }, rArm: { dir: [-0.05, -0.6, 0.8] } }),
      k(4, STAND, HANDLE, { spine: { x: 6 }, head: { x: 4 } }),
    ],
  },
  /* At the stove: the left paw on the pan, the right stirring, a toss of the pan now and then. */
  cook: {
    seconds: 2.4,
    loop: true,
    keys: [
      k(0, STAND, {
        spine: { x: 10 },
        head: { x: 14 },
        lArm: { dir: [0.35, -0.6, 0.72] },
        lFore: { dir: [-0.1, -0.1, 0.99] },
        rArm: { dir: [-0.15, -0.6, 0.79] },
        rFore: { dir: [0.3, -0.35, 0.89] },
      }),
      k(0.4, STAND, {
        spine: { x: 10 },
        head: { x: 14 },
        lArm: { dir: [0.35, -0.6, 0.72] },
        lFore: { dir: [-0.1, -0.1, 0.99] },
        rArm: { dir: [-0.25, -0.55, 0.8] },
        rFore: { dir: [0.5, -0.3, 0.81] },
      }),
      k(0.8, STAND, {
        spine: { x: 10 },
        head: { x: 14 },
        lArm: { dir: [0.35, -0.6, 0.72] },
        lFore: { dir: [-0.1, -0.1, 0.99] },
        rArm: { dir: [-0.1, -0.65, 0.75] },
        rFore: { dir: [0.15, -0.4, 0.9] },
      }),
      k(1.2, STAND, {
        spine: { x: 8 },
        head: { x: 8 },
        lArm: { dir: [0.35, -0.5, 0.79] },
        lFore: { dir: [-0.1, 0.12, 0.99] },
        rArm: { dir: [-0.15, -0.6, 0.79] },
        rFore: { dir: [0.3, -0.35, 0.89] },
        at: [0, 0.004, 0],
      }),
      k(1.45, STAND, {
        spine: { x: 10 },
        head: { x: 2 },
        lArm: { dir: [0.35, -0.62, 0.7] },
        lFore: { dir: [-0.1, -0.16, 0.98] },
        rArm: { dir: [-0.15, -0.6, 0.79] },
        rFore: { dir: [0.3, -0.35, 0.89] },
        at: [0, -0.006, 0],
      }),
      k(2.0, STAND, {
        spine: { x: 10 },
        head: { x: 14 },
        lArm: { dir: [0.35, -0.6, 0.72] },
        lFore: { dir: [-0.1, -0.1, 0.99] },
        rArm: { dir: [-0.25, -0.55, 0.8] },
        rFore: { dir: [0.5, -0.3, 0.81] },
      }),
      k(2.4, STAND, {
        spine: { x: 10 },
        head: { x: 14 },
        lArm: { dir: [0.35, -0.6, 0.72] },
        lFore: { dir: [-0.1, -0.1, 0.99] },
        rArm: { dir: [-0.15, -0.6, 0.79] },
        rFore: { dir: [0.3, -0.35, 0.89] },
      }),
    ],
  },
};

/** The face each acting clip wears when nobody asks for one. */
export const ACTING_CLIP_FACES: Partial<
  Readonly<Record<ActingClip, readonly { readonly at: number; readonly expression: Expression }[]>>
> = {
  drive: [{ at: 0, expression: 'neutral' }],
  'pose-arms-folded': [{ at: 0.4, expression: 'smug' }],
  'pose-nod': [{ at: 0.3, expression: 'smug' }],
  'pose-flex': [{ at: 0.3, expression: 'happy' }],
  'pose-wink': [
    { at: 0, expression: 'smug' },
    { at: 0.55, expression: 'wink' },
    { at: 1.3, expression: 'smug' },
  ],
  'dance-groove': [{ at: 0, expression: 'happy' }],
  'dance-party': [{ at: 0, expression: 'happy' }],
  'desk-type': [
    { at: 0, expression: 'neutral' },
    { at: 1.5, expression: 'happy' },
    { at: 2.4, expression: 'neutral' },
  ],
  'bar-serve': [{ at: 0, expression: 'happy' }],
};
