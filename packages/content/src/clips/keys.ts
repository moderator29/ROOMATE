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
  /**
   * Leaves the hips where the keys put them. Every other clip is grounded as
   * it is built: the hips are carried down or up so the lowest foot stays on
   * the floor, whatever the knees are doing.
   */
  readonly free?: boolean;
  /**
   * A seated clip: the rig measures the hips through it and sets the body on
   * the cushion by them, as it does for the generated `sit`.
   */
  readonly seated?: boolean;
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

/** The other side of a pose: left for right, turns mirrored across his middle. */
export function mirrorPose(pose: KeyPose): KeyPose {
  const out: Record<string, unknown> = {};
  for (const [name, turn] of Object.entries(pose) as [string, unknown][]) {
    if (name === 'at') {
      const at = turn as readonly [number, number, number];
      out['at'] = [-at[0], at[1], at[2]];
      continue;
    }
    const other = name.startsWith('l')
      ? `r${name.slice(1)}`
      : name.startsWith('r')
        ? `l${name.slice(1)}`
        : name;
    const t = turn as PartTurn;
    out[other] =
      'dir' in t
        ? { dir: [-t.dir[0], t.dir[1], t.dir[2]] }
        : { x: t.x ?? 0, y: -(t.y ?? 0), z: -(t.z ?? 0) };
  }
  return out;
}

/** Later poses win, part by part. */
export function withPose(...poses: readonly KeyPose[]): KeyPose {
  return Object.assign({}, ...poses) as KeyPose;
}

/** Standing easy: arms down, elbows soft, the base every clip starts from. */
export const STAND: KeyPose = {
  spine: { x: 2 },
  head: { x: -2 },
  lArm: { z: -74, x: -6 },
  rArm: { z: 74, x: -6 },
  lFore: { y: -16 },
  rFore: { y: 16 },
  lHand: { z: -6 },
  rHand: { z: 6 },
};

/* Paws people put places, aimed rather than bent. */
const L_HAND_ON_HIP: KeyPose = {
  lArm: { dir: [0.9, -0.4, -0.2] },
  lFore: { dir: [-0.5, -0.82, 0.24] },
  lHand: { z: 10 },
};
const R_HAND_ON_HIP = mirrorPose(L_HAND_ON_HIP);
const L_HAND_ON_BELLY: KeyPose = {
  lArm: { dir: [0.3, -0.8, 0.5] },
  lFore: { dir: [-0.88, 0.08, 0.46] },
};
const R_FACEPALM: KeyPose = {
  rArm: { dir: [0.18, -0.42, 0.89] },
  rFore: { dir: [0.24, 0.86, 0.45] },
  rHand: { x: -20 },
};
const L_HUG_SELF: KeyPose = {
  lArm: { dir: [0.22, -0.55, 0.8] },
  lFore: { dir: [-0.86, 0.3, 0.42] },
};
const L_BEHIND_BACK: KeyPose = {
  lArm: { dir: [0.32, -0.8, -0.5] },
  lFore: { dir: [-0.8, -0.25, -0.55] },
};
const R_PHONE_AT_EAR: KeyPose = {
  rArm: { dir: [-0.78, -0.2, 0.36] },
  rFore: { dir: [0.38, 0.9, -0.12] },
  rHand: { x: -15 },
};
const ARMS_UP_V: KeyPose = { lArm: { z: 58, x: -10 }, rArm: { z: -58, x: -10 } };
const SIT_LEGS: KeyPose = {
  lThigh: { x: -86, z: 6 },
  rThigh: { x: -86, z: -6 },
  lShin: { x: 84 },
  rShin: { x: 84 },
  lFoot: { x: -6 },
  rFoot: { x: -6 },
};

const k = (t: number, ...poses: readonly KeyPose[]): ClipKey => ({ t, pose: withPose(...poses) });

/** The same clip with left and right swapped. */
function mirrorClip(def: AuthoredClipDef): AuthoredClipDef {
  return { ...def, keys: def.keys.map((key) => ({ t: key.t, pose: mirrorPose(key.pose) })) };
}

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
  /* ---- Rest. Built to lie back in the bed staging: on his back, one arm flung up. */
  'sleep-bed': {
    free: true,
    seconds: 4.4,
    loop: true,
    breath: { degrees: 3, seconds: 4.4 },
    keys: [
      k(0, STAND, L_HAND_ON_BELLY, {
        rArm: { dir: [-0.55, 0.8, 0.1] },
        rFore: { dir: [0.75, 0.6, 0.1] },
        head: { x: 6, z: 22, y: -10 },
        neck: { z: 6 },
        lThigh: { x: -22, z: 14 },
        lShin: { x: 38 },
        lFoot: { x: 20 },
        rFoot: { x: 24 },
      }),
      k(2.2, STAND, L_HAND_ON_BELLY, {
        rArm: { dir: [-0.55, 0.8, 0.1] },
        rFore: { dir: [0.75, 0.6, 0.1] },
        head: { x: 9, z: 24, y: -12 },
        neck: { z: 6 },
        lThigh: { x: -22, z: 14 },
        lShin: { x: 38 },
        lFoot: { x: 20 },
        rFoot: { x: 24 },
      }),
      k(4.4, STAND, L_HAND_ON_BELLY, {
        rArm: { dir: [-0.55, 0.8, 0.1] },
        rFore: { dir: [0.75, 0.6, 0.1] },
        head: { x: 6, z: 22, y: -10 },
        neck: { z: 6 },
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
    seated: true,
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
  /* Caught mid-act: a jolt, then stock-still with the paws in the air. */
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

  /* ---- Travel (Lane D). Seated in a car or a cabin seat: the legs folded as on a sofa. */
  /* Both paws on the wheel at ten to two, eyes on the road, the wheel worked a little. */
  drive: {
    free: true,
    seated: true,
    seconds: 4,
    loop: true,
    breath: { degrees: 1.5, seconds: 4 },
    keys: [0, 1.3, 2.6, 4].map((t, i) =>
      k(t, STAND, SIT_LEGS, {
        at: [0, -0.2, -0.02],
        spine: { x: -4 },
        chest: { x: 2, y: i === 1 ? 3 : i === 2 ? -3 : 0 },
        head: { x: -4, y: i === 1 ? 6 : i === 2 ? -4 : 0 },
        lArm: { dir: [0.3, -0.18, 0.94] },
        lFore: { dir: [-0.42, i === 1 ? 0.3 : 0.22, 0.88] },
        rArm: { dir: [-0.3, -0.18, 0.94] },
        rFore: { dir: [0.42, i === 2 ? 0.3 : 0.22, 0.88] },
        lHand: { z: -10 },
        rHand: { z: 10 },
      }),
    ),
  },
  /* A passenger: paws on the knees, looking out of the window and back. */
  ride: {
    free: true,
    seated: true,
    seconds: 6,
    loop: true,
    breath: { degrees: 2, seconds: 3 },
    keys: [0, 2, 3.4, 6].map((t, i) =>
      k(t, STAND, SIT_LEGS, {
        at: [0, -0.2, -0.03],
        spine: { x: -8 },
        head: { x: -2, y: i === 1 || i === 2 ? 28 : 0 },
        neck: { y: i === 1 || i === 2 ? 10 : 0 },
        lArm: { dir: [0.28, -0.82, 0.5] },
        lFore: { dir: [-0.05, -0.35, 0.94] },
        rArm: { dir: [-0.28, -0.82, 0.5] },
        rFore: { dir: [0.05, -0.35, 0.94] },
      }),
    ),
  },
  /* Squeezed in the back: knees up, elbows in, shoulders hunched, a look at whoever is spreading out. */
  squeeze: {
    free: true,
    seated: true,
    seconds: 3.2,
    loop: true,
    keys: [0, 1.4, 2.2, 3.2].map((t, i) =>
      k(t, STAND, SIT_LEGS, {
        at: [0, -0.18, -0.02],
        lThigh: { x: -98, z: -4 },
        rThigh: { x: -98, z: 4 },
        lShin: { x: 104 },
        rShin: { x: 104 },
        spine: { x: 6 },
        chest: { x: 4 },
        lShoulder: { z: 14 },
        rShoulder: { z: -14 },
        head: { x: 4, y: i === 1 ? -26 : i === 2 ? 22 : 0 },
        lArm: { dir: [0.08, -0.7, 0.7] },
        lFore: { dir: [-0.6, 0.1, 0.79] },
        rArm: { dir: [-0.08, -0.7, 0.7] },
        rFore: { dir: [0.6, 0.12, 0.79] },
      }),
    ),
  },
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
  squeeze: [
    { at: 0, expression: 'frustrated' },
    { at: 2.2, expression: 'embarrassed' },
  ],
  marshal: [{ at: 0, expression: 'happy' }],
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
