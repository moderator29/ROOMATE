/**
 * How each raccoon is built for standing at a worktop: where his shoulders
 * are over his own feet, how far his wrist reaches from them, and how far
 * his belly stands out in front, metres, in the idle he stands in.
 *
 * Measured off the shipped bodies; `cookStance.test.ts` in the client reads
 * the models again and fails if one has moved.
 */

import type { CharacterId } from '../characters.js';

export interface CookBody {
  readonly shoulderY: number;
  readonly shoulderZ: number;
  /** His left and right shoulder, across him. */
  readonly leftX: number;
  readonly rightX: number;
  /** Shoulder to wrist, at full stretch. */
  readonly arm: number;
  readonly belly: number;
}

export const COOK_BODIES: Readonly<Record<CharacterId, CookBody>> = {
  boss: { shoulderY: 0.71, leftX: 0.21, rightX: -0.17, shoulderZ: 0.14, arm: 0.27, belly: 0.33 },
  billpayer: {
    shoulderY: 0.79,
    leftX: 0.18,
    rightX: -0.19,
    shoulderZ: 0.27,
    arm: 0.32,
    belly: 0.39,
  },
  freeloader: {
    shoulderY: 0.82,
    leftX: 0.18,
    rightX: -0.18,
    shoulderZ: 0.3,
    arm: 0.35,
    belly: 0.46,
  },
  bosslady: {
    shoulderY: 0.83,
    leftX: -0.03,
    rightX: -0.29,
    shoulderZ: 0.03,
    arm: 0.34,
    belly: 0.24,
  },
  landlord: {
    shoulderY: 0.88,
    leftX: 0.21,
    rightX: -0.22,
    shoulderZ: 0.25,
    arm: 0.34,
    belly: 0.45,
  },
  cryptodegen: {
    shoulderY: 0.82,
    leftX: 0.16,
    rightX: -0.16,
    shoulderZ: 0.14,
    arm: 0.31,
    belly: 0.33,
  },
  nightowl: { shoulderY: 0.8, leftX: 0.17, rightX: -0.16, shoulderZ: 0.15, arm: 0.3, belly: 0.33 },
  gymbro: { shoulderY: 0.86, leftX: 0.19, rightX: -0.19, shoulderZ: 0.16, arm: 0.32, belly: 0.27 },
  rider: { shoulderY: 0.82, leftX: 0.16, rightX: -0.13, shoulderZ: 0.18, arm: 0.31, belly: 0.37 },
  shopkeeper: { shoulderY: 0.7, leftX: 0.18, rightX: -0.15, shoulderZ: 0.2, arm: 0.3, belly: 0.36 },
  cook: { shoulderY: 0.66, leftX: 0.15, rightX: -0.16, shoulderZ: 0.25, arm: 0.29, belly: 0.38 },
  server: { shoulderY: 0.7, leftX: 0.18, rightX: -0.16, shoulderZ: 0.28, arm: 0.3, belly: 0.4 },
  caretaker: { shoulderY: 0.7, leftX: 0.19, rightX: -0.16, shoulderZ: 0.21, arm: 0.3, belly: 0.37 },
  meterreader: {
    shoulderY: 0.86,
    leftX: 0.19,
    rightX: -0.14,
    shoulderZ: 0.26,
    arm: 0.32,
    belly: 0.46,
  },
  nurse: { shoulderY: 0.85, leftX: -0.01, rightX: -0.29, shoulderZ: -0.01, arm: 0.31, belly: 0.2 },
  student: {
    shoulderY: 0.83,
    leftX: -0.03,
    rightX: -0.29,
    shoulderZ: 0.03,
    arm: 0.34,
    belly: 0.24,
  },
  influencer: {
    shoulderY: 0.78,
    leftX: 0.18,
    rightX: -0.16,
    shoulderZ: 0.2,
    arm: 0.31,
    belly: 0.35,
  },
  musician: { shoulderY: 0.8, leftX: 0.19, rightX: -0.15, shoulderZ: 0.15, arm: 0.32, belly: 0.32 },
  techbro: { shoulderY: 0.85, leftX: 0.14, rightX: -0.19, shoulderZ: 0.23, arm: 0.33, belly: 0.4 },
  banker: { shoulderY: 0.85, leftX: 0.17, rightX: -0.15, shoulderZ: 0.17, arm: 0.35, belly: 0.3 },
};

export const COOK_STANCE = {
  /** Between his belly and the edge of the worktop. */
  bellyGap: 0.005,
  /** How far under his shoulder a worktop is easy: higher, and he wants the stool. */
  easyUnderShoulder: 0.27,
  /** How far past the edge a wrist is ever asked to go. */
  wristPast: 0.075,
  /** How far past the edge the knife comes down, */
  knifePast: 0.07,
  /** and how much of his arm, past what his belly takes up, is kept back from it. */
  knifeSpare: 0.04,
} as const;
