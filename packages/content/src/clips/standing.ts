/**
 * Standing at rest: the most-seen pose in the game.
 *
 * The generated idle every model carries holds the arms out from the sides
 * with the palms forward, half way to the T the model was made in; fifteen
 * of the cast stood like that on the creation stage, in the flat and in
 * every shop (the founder's sheet of 22 December). These are authored from
 * the bind pose instead, so the arms hang and the palms turn in on every
 * rig alike, and each raccoon stands as himself: weight on one leg, and
 * what his paws do when he has nothing to do with them.
 *
 * One clip a character (`standClipFor`), built the first time it is played.
 * Breath is baked in; the weight that moves from foot to foot, the look
 * round and the eyes are the life layer's, over the top, as for every clip.
 */

import type { AuthoredClipDef, KeyPose } from './keys.js';
import {
  L_BEHIND_BACK,
  L_HAND_ON_BELLY,
  L_HAND_ON_HIP,
  R_HAND_ON_HIP,
  STAND,
  k,
  mirrorClip,
  mirrorPose,
} from './kit.js';

/** Weight on his right leg, the left knee soft, arms hanging with the elbows a little bent. */
const EASY: KeyPose = {
  hips: { z: 3 },
  spine: { x: 2, z: -2 },
  chest: { z: -1 },
  head: { x: -2, y: 3, z: 1 },
  lThigh: { x: -8, z: 3 },
  lShin: { x: 14 },
  lFoot: { x: -5 },
  lArm: { z: -73, x: -5 },
  rArm: { z: 76, x: -8 },
  lFore: { y: -20 },
  rFore: { y: 13 },
};

const R_BEHIND_BACK = mirrorPose(L_BEHIND_BACK);
const R_HAND_ON_BELLY = mirrorPose(L_HAND_ON_BELLY);

/** Arms folded across the chest. */
const FOLDED: KeyPose = {
  lArm: { dir: [0.38, -0.62, 0.68] },
  rArm: { dir: [-0.38, -0.58, 0.72] },
  lFore: { dir: [-0.93, 0.12, 0.34] },
  rFore: { dir: [0.92, 0.22, 0.32] },
  lHand: { z: -10 },
  rHand: { z: 10 },
};

/** Paws clasped low in front of him. */
const CLASPED: KeyPose = {
  lArm: { dir: [0.28, -0.9, 0.33] },
  lFore: { dir: [-0.62, -0.58, 0.53] },
  rArm: { dir: [-0.28, -0.9, 0.33] },
  rFore: { dir: [0.62, -0.58, 0.53] },
};

/** The breath out: the chest settles, and whatever hangs settles with it. */
const SETTLED: KeyPose = { chest: { x: 2, z: 1 } };

const SECONDS = 8.8;

function standing(style: KeyPose, other = false): AuthoredClipDef {
  const def: AuthoredClipDef = {
    seconds: SECONDS,
    loop: true,
    breath: { degrees: 2.2, seconds: SECONDS / 2 },
    keys: [
      k(0, STAND, EASY, style),
      k(SECONDS / 2, STAND, EASY, SETTLED, style),
      k(SECONDS, STAND, EASY, style),
    ],
  };
  /* `other`: the same stance on the other leg, so a row of them is not a parade. */
  return other ? mirrorClip(def) : def;
}

export const STAND_CLIP_NAMES = [
  'stand',
  'stand-boss',
  'stand-billpayer',
  'stand-freeloader',
  'stand-bosslady',
  'stand-landlord',
  'stand-cryptodegen',
  'stand-nightowl',
  'stand-gymbro',
  'stand-rider',
  'stand-shopkeeper',
  'stand-cook',
  'stand-server',
  'stand-caretaker',
  'stand-meterreader',
  'stand-nurse',
  'stand-student',
  'stand-influencer',
  'stand-musician',
  'stand-techbro',
  'stand-banker',
] as const;
export type StandClip = (typeof STAND_CLIP_NAMES)[number];

export const STAND_CLIP_DEFS: Readonly<Record<StandClip, AuthoredClipDef>> = {
  /* Anybody with no stance of his own. */
  stand: standing({}),
  /* Runs the flat: a paw on his hip, chest open, chin up. */
  'stand-boss': standing({ ...R_HAND_ON_HIP, chest: { x: -4, z: -1 }, head: { x: -4, y: 4 } }),
  /* Carries the flat: braced, arms in close, a little bowed by it. */
  'stand-billpayer': standing(
    {
      spine: { x: 6, z: -2 },
      head: { x: 3, y: -3 },
      lArm: { z: -80, x: -10 },
      rArm: { z: 80, x: -10 },
      lFore: { y: -30 },
      rFore: { y: 30 },
    },
    true,
  ),
  /* Does nothing, ever: sunk onto one hip, arms hanging dead. */
  'stand-freeloader': standing({
    hips: { z: 6 },
    spine: { x: 5, z: -5 },
    head: { x: 2, z: 5 },
    lArm: { z: -78, x: 4 },
    rArm: { z: 78, x: 4 },
    lFore: { y: -8 },
    rFore: { y: 8 },
  }),
  /* Runs the building: a paw on her hip, the other free for the clipboard, chin level. */
  'stand-bosslady': standing({ ...L_HAND_ON_HIP, chest: { x: -3 }, head: { x: -5, y: -4 } }, true),
  /* Owns it: paws behind his back, chest out, looking down his nose. */
  'stand-landlord': standing({
    ...L_BEHIND_BACK,
    ...R_BEHIND_BACK,
    chest: { x: -5 },
    head: { x: -5, y: 2 },
  }),
  /* Half in his phone even without it: a paw up at his chest, head down to it, the other on his hip. */
  'stand-cryptodegen': standing(
    {
      ...L_HAND_ON_HIP,
      spine: { x: 6, z: -2 },
      head: { x: 8, y: -4 },
      rArm: { dir: [-0.3, -0.75, 0.59] },
      rFore: { dir: [0.2, 0.5, 0.84] },
    },
    true,
  ),
  /* Up all night: folded forward, head hanging, arms forward of him. */
  'stand-nightowl': standing({
    hips: { z: 2 },
    spine: { x: 8, z: -1 },
    chest: { x: 4 },
    head: { x: 10, z: 4 },
    lArm: { z: -80, x: -14 },
    rArm: { z: 80, x: -14 },
    lFore: { y: -10 },
    rFore: { y: 10 },
  }),
  /* Arms held off his lats, chest up, feet apart. */
  'stand-gymbro': standing({
    hips: { z: 1 },
    spine: { x: -2 },
    chest: { x: -6 },
    head: { x: -2, y: -3 },
    lArm: { z: -58, x: -4 },
    rArm: { z: 58, x: -4 },
    lFore: { y: -28 },
    rFore: { y: 28 },
    lThigh: { x: -4, z: 8 },
    rThigh: { z: -6 },
    lShin: { x: 8 },
  }),
  /* Between drops: a paw on his hip, looking for the next one. */
  'stand-rider': standing({ ...L_HAND_ON_HIP, spine: { x: 3, z: -2 }, head: { x: -2, y: 10 } }),
  /* Behind her counter: both paws resting on her apron. */
  'stand-shopkeeper': standing(
    { ...L_HAND_ON_BELLY, ...R_HAND_ON_BELLY, chest: { x: -2 }, head: { x: -2, z: 3 } },
    true,
  ),
  /* Waiting on an order: arms folded. */
  'stand-cook': standing({ ...FOLDED, spine: { x: -3, z: -2 }, head: { x: -3, z: -3 } }),
  /* Front of house: one paw behind his back, the other across his waist. */
  'stand-server': standing({
    ...L_BEHIND_BACK,
    spine: { x: -1, z: -1 },
    rArm: { dir: [-0.35, -0.85, 0.39] },
    rFore: { dir: [0.55, 0.05, 0.83] },
    head: { x: -3, y: 2 },
  }),
  /* Has seen every fault in the building: both paws on his hips. */
  'stand-caretaker': standing(
    { ...L_HAND_ON_HIP, ...R_HAND_ON_HIP, spine: { x: 4, z: -2 }, head: { x: 2, y: 5 } },
    true,
  ),
  /* Here to read the meter: straight up and down, arms by his sides. */
  'stand-meterreader': standing({
    hips: { z: 1 },
    spine: { x: 0 },
    head: { x: -2 },
    lThigh: { x: -2, z: 1 },
    lShin: { x: 4 },
    lFoot: { x: -2 },
    lArm: { z: -80, x: -2 },
    rArm: { z: 80, x: -2 },
    lFore: { y: -6 },
    rFore: { y: 6 },
  }),
  /* On the ward: paws clasped in front of her. */
  'stand-nurse': standing({ ...CLASPED, head: { x: -1, z: 3 } }, true),
  /* Not sure he should be here: one paw holding the other arm. */
  'stand-student': standing({
    spine: { x: 3, z: -2 },
    head: { x: 4, z: -4 },
    lArm: { dir: [0.2, -0.75, 0.63] },
    lFore: { dir: [-0.9, -0.1, 0.42] },
    rArm: { z: 78, x: -2 },
    rFore: { y: 8 },
  }),
  /* Always in shot: hip out, a paw on it, head tilted to the lens. */
  'stand-influencer': standing(
    { ...R_HAND_ON_HIP, hips: { z: 6 }, head: { x: -2, y: 6, z: -6 }, lFore: { y: -40 } },
    true,
  ),
  /* Hears a beat nobody else does: loose, well onto one leg. */
  'stand-musician': standing({
    hips: { z: 5 },
    spine: { x: 2, z: -4 },
    head: { x: 2, y: -6, z: 3 },
    lArm: { z: -70, x: -8 },
    lFore: { y: -30 },
  }),
  /* Has opinions: arms folded, onto one hip. */
  'stand-techbro': standing({ ...FOLDED, hips: { z: 4 }, head: { x: -2, y: 5 } }, true),
  /* Counts yours: paws behind his back, upright. */
  'stand-banker': standing(
    { ...L_BEHIND_BACK, ...R_BEHIND_BACK, chest: { x: -4 }, head: { x: -2, y: -3 } },
    true,
  ),
};

/** The clip this character stands at rest in. */
export function standClipFor(characterId: string): StandClip {
  const own = `stand-${characterId}`;
  return STAND_CLIP_NAMES.find((name) => name === own) ?? 'stand';
}

/** True for a clip that is only standing at rest: the rig treats it as his idle. */
export function isStandClip(name: string): name is StandClip {
  return (STAND_CLIP_NAMES as readonly string[]).includes(name);
}
