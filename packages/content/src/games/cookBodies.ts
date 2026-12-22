/**
 * How each raccoon is built for standing at a worktop: where his shoulders
 * are over his own feet, how far his wrist reaches from them, and how far
 * his belly stands out in front, metres, as he stands at rest.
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
  boss: { shoulderY: 0.74, leftX: 0.21, rightX: -0.19, shoulderZ: 0.05, arm: 0.27, belly: 0.33 },
  billpayer: {
    shoulderY: 0.84,
    leftX: 0.2,
    rightX: -0.18,
    shoulderZ: 0.11,
    arm: 0.32,
    belly: 0.32,
  },
  freeloader: {
    shoulderY: 0.89,
    leftX: 0.19,
    rightX: -0.19,
    shoulderZ: 0.18,
    arm: 0.35,
    belly: 0.34,
  },
  bosslady: {
    shoulderY: 0.88,
    leftX: -0.02,
    rightX: -0.3,
    shoulderZ: -0.07,
    arm: 0.34,
    belly: 0.13,
  },
  landlord: {
    shoulderY: 0.93,
    leftX: 0.21,
    rightX: -0.25,
    shoulderZ: 0.08,
    arm: 0.34,
    belly: 0.36,
  },
  cryptodegen: {
    shoulderY: 0.85,
    leftX: 0.17,
    rightX: -0.17,
    shoulderZ: 0.08,
    arm: 0.31,
    belly: 0.29,
  },
  nightowl: { shoulderY: 0.84, leftX: 0.16, rightX: -0.19, shoulderZ: 0.07, arm: 0.3, belly: 0.25 },
  gymbro: { shoulderY: 0.9, leftX: 0.2, rightX: -0.21, shoulderZ: 0, arm: 0.32, belly: 0.24 },
  rider: { shoulderY: 0.87, leftX: 0.16, rightX: -0.15, shoulderZ: 0.1, arm: 0.31, belly: 0.28 },
  shopkeeper: {
    shoulderY: 0.74,
    leftX: 0.2,
    rightX: -0.14,
    shoulderZ: 0.06,
    arm: 0.3,
    belly: 0.29,
  },
  cook: { shoulderY: 0.71, leftX: 0.17, rightX: -0.17, shoulderZ: 0.13, arm: 0.29, belly: 0.38 },
  server: { shoulderY: 0.74, leftX: 0.19, rightX: -0.17, shoulderZ: 0.14, arm: 0.3, belly: 0.37 },
  caretaker: { shoulderY: 0.74, leftX: 0.2, rightX: -0.17, shoulderZ: 0.13, arm: 0.3, belly: 0.32 },
  meterreader: {
    shoulderY: 0.9,
    leftX: 0.2,
    rightX: -0.15,
    shoulderZ: 0.16,
    arm: 0.32,
    belly: 0.38,
  },
  nurse: { shoulderY: 0.91, leftX: 0, rightX: -0.29, shoulderZ: -0.11, arm: 0.31, belly: 0.08 },
  student: {
    shoulderY: 0.88,
    leftX: -0.03,
    rightX: -0.31,
    shoulderZ: -0.06,
    arm: 0.34,
    belly: 0.08,
  },
  influencer: {
    shoulderY: 0.83,
    leftX: 0.2,
    rightX: -0.15,
    shoulderZ: 0.11,
    arm: 0.31,
    belly: 0.33,
  },
  musician: { shoulderY: 0.85, leftX: 0.16, rightX: -0.2, shoulderZ: 0.05, arm: 0.32, belly: 0.28 },
  techbro: { shoulderY: 0.92, leftX: 0.15, rightX: -0.2, shoulderZ: 0.14, arm: 0.33, belly: 0.3 },
  banker: { shoulderY: 0.9, leftX: 0.18, rightX: -0.15, shoulderZ: 0.07, arm: 0.35, belly: 0.26 },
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
