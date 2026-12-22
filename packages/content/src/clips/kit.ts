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
    if (typeof turn === 'number') {
      out[name === 'rPawToMouth' ? 'lPawToMouth' : name === 'lPawToMouth' ? 'rPawToMouth' : name] =
        turn;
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

/**
 * The reference body (The Boss, 1.478 m), read off the rig on 16 December
 * once bodies were measured standing: his hip bone 0.405 m over his soles
 * standing, his knee 0.2 m over them, his hip bone 0.04 m over the hip
 * joints. A clip's `at` is in body units: one moves him `AT_UNIT_M`.
 */
export const STAND_HIP_M = 0.405;
export const KNEE_OVER_SOLE_M = 0.2;
export const HIP_OVER_JOINT_M = 0.04;
export const AT_UNIT_M = 1.3;

/**
 * How far ahead of his middle (the box the game centres him on) a seated
 * raccoon's hip bone goes before a clip's own forward shift: the reference
 * body's, so every body sits where he does (`AuthoredClipDef.seat`).
 */
export const HIP_AHEAD_OF_MIDDLE_M = 0.06;

/** How far a seated clip shifts the hips forward of standing (`hipAt`): back onto the cushion. */
export const SEAT_HIP_FORWARD_M = -0.05;

/** So a seated raccoon's hip bone is this far ahead of his origin. */
export const SEATED_HIP_AHEAD_M = HIP_AHEAD_OF_MIDDLE_M + SEAT_HIP_FORWARD_M;

/** Sat square on a seat at his knee: his hip bone over his soles, and the cushion under him. */
export const SEAT_HIP_M = 0.2;
export const SEAT_CUSHION_M = 0.15;

/** The `at` that puts his hip bone `hipOverFloorM` over his soles. */
export function hipAt(
  hipOverFloorM: number,
  forwardM = SEAT_HIP_FORWARD_M,
): readonly [number, number, number] {
  return [0, (hipOverFloorM - STAND_HIP_M) / AT_UNIT_M, forwardM / AT_UNIT_M];
}

/**
 * Legs for a car seat: a car's cushion is a hand's width over its floor,
 * so the legs go forward into the footwell instead of down. The thighs
 * stay level, the shins reach forward and down to the floor, the soles
 * come up off it heel-first, the way a driver's feet sit by the pedals.
 * The hips go `hipOverFloorM` above the soles, which are on the origin:
 * a rider's origin is the footwell floor (`HERO_CAR.floorY`).
 */
export function carLegs(hipOverFloorM: number): KeyPose {
  /* How far below level the shins point: they span the drop from knee to floor. */
  const knee = Math.max(0, hipOverFloorM - HIP_OVER_JOINT_M);
  const below = (Math.asin(Math.min(0.95, knee / KNEE_OVER_SOLE_M)) * 180) / Math.PI;
  const shin = Math.round(below);
  return {
    lThigh: { x: -90, z: 5 },
    rThigh: { x: -90, z: -5 },
    lShin: { x: shin },
    rShin: { x: shin },
    lFoot: { x: Math.round(60 - below) },
    rFoot: { x: Math.round(60 - below) },
    at: hipAt(hipOverFloorM),
  };
}

export const k = (t: number, ...poses: readonly KeyPose[]): ClipKey => ({
  t,
  pose: withPose(...poses),
});

/** The same clip with left and right swapped. */
export function mirrorClip(def: AuthoredClipDef): AuthoredClipDef {
  return { ...def, keys: def.keys.map((key) => ({ t: key.t, pose: mirrorPose(key.pose) })) };
}

/**
 * His mouth, from the tip of his nose (the furthest-forward fur on his
 * snout): metres down, and back. A can's rim goes here (`rPawToMouth`);
 * aimed at the nose, the can looked like a second snout.
 */
export const MOUTH_UNDER_NOSE_M: readonly [number, number] = [0.045, 0.005];

/** How far out from the skin his mouth is drawn on a rim meets his lips, metres. */
export const LIPS_AHEAD_M = 0.014;

/**
 * Which way a can points at his lips (`rPawToMouth`), base to rim, in his
 * own frame (x to his left, y up, z the way he faces): in toward his
 * middle from the right paw, rim down and back to the mouth, base tipped
 * up. Written for the right paw; the left is its mirror.
 */
export const CAN_AT_LIPS_TILT: readonly [number, number, number] = [0.42, -0.42, -0.8];
