/**
 * The pieces clips are built from: the standing base, paws put places, the
 * seated legs, and the helpers that join and mirror poses. Shared by the
 * clip tables (`keys.ts`, `acting.ts`).
 */

import type { AuthoredClipDef, ClipKey, KeyPose, PartTurn } from './keys.js';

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
export const L_HAND_ON_HIP: KeyPose = {
  lArm: { dir: [0.9, -0.4, -0.2] },
  lFore: { dir: [-0.5, -0.82, 0.24] },
  lHand: { z: 10 },
};
export const R_HAND_ON_HIP = mirrorPose(L_HAND_ON_HIP);
export const L_HAND_ON_BELLY: KeyPose = {
  lArm: { dir: [0.3, -0.8, 0.5] },
  lFore: { dir: [-0.88, 0.08, 0.46] },
};
export const R_FACEPALM: KeyPose = {
  rArm: { dir: [0.18, -0.42, 0.89] },
  rFore: { dir: [0.24, 0.86, 0.45] },
  rHand: { x: -20 },
};
export const L_HUG_SELF: KeyPose = {
  lArm: { dir: [0.22, -0.55, 0.8] },
  lFore: { dir: [-0.86, 0.3, 0.42] },
};
export const L_BEHIND_BACK: KeyPose = {
  lArm: { dir: [0.32, -0.8, -0.5] },
  lFore: { dir: [-0.8, -0.25, -0.55] },
};
export const R_PHONE_AT_EAR: KeyPose = {
  rArm: { dir: [-0.78, -0.2, 0.36] },
  rFore: { dir: [0.38, 0.9, -0.12] },
  rHand: { x: -15 },
};
export const ARMS_UP_V: KeyPose = { lArm: { z: 58, x: -10 }, rArm: { z: -58, x: -10 } };
export const SIT_LEGS: KeyPose = {
  lThigh: { x: -86, z: 6 },
  rThigh: { x: -86, z: -6 },
  lShin: { x: 84 },
  rShin: { x: 84 },
  lFoot: { x: -6 },
  rFoot: { x: -6 },
};

export const k = (t: number, ...poses: readonly KeyPose[]): ClipKey => ({
  t,
  pose: withPose(...poses),
});

/** The same clip with left and right swapped. */
export function mirrorClip(def: AuthoredClipDef): AuthoredClipDef {
  return { ...def, keys: def.keys.map((key) => ({ t: key.t, pose: mirrorPose(key.pose) })) };
}
