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
  boss: { shoulderY: 0.61, leftX: 0.17, rightX: -0.16, shoulderZ: 0.02, arm: 0.22, belly: 0.18 },
  billpayer: {
    shoulderY: 0.7,
    leftX: 0.17,
    rightX: -0.15,
    shoulderZ: 0.07,
    arm: 0.27,
    belly: 0.21,
  },
  freeloader: {
    shoulderY: 0.74,
    leftX: 0.16,
    rightX: -0.16,
    shoulderZ: 0.12,
    arm: 0.29,
    belly: 0.22,
  },
  bosslady: {
    shoulderY: 0.73,
    leftX: 0.01,
    rightX: -0.23,
    shoulderZ: -0.07,
    arm: 0.28,
    belly: 0.09,
  },
  landlord: {
    shoulderY: 0.77,
    leftX: 0.17,
    rightX: -0.21,
    shoulderZ: 0.04,
    arm: 0.28,
    belly: 0.21,
  },
  cryptodegen: {
    shoulderY: 0.71,
    leftX: 0.14,
    rightX: -0.14,
    shoulderZ: 0.04,
    arm: 0.25,
    belly: 0.18,
  },
  nightowl: {
    shoulderY: 0.69,
    leftX: 0.14,
    rightX: -0.15,
    shoulderZ: 0.04,
    arm: 0.25,
    belly: 0.16,
  },
  gymbro: { shoulderY: 0.74, leftX: 0.16, rightX: -0.17, shoulderZ: -0.02, arm: 0.27, belly: 0.15 },
  rider: { shoulderY: 0.72, leftX: 0.13, rightX: -0.12, shoulderZ: 0.06, arm: 0.26, belly: 0.21 },
  shopkeeper: {
    shoulderY: 0.61,
    leftX: 0.17,
    rightX: -0.12,
    shoulderZ: 0.02,
    arm: 0.25,
    belly: 0.2,
  },
  cook: { shoulderY: 0.58, leftX: 0.14, rightX: -0.14, shoulderZ: 0.09, arm: 0.24, belly: 0.25 },
  server: { shoulderY: 0.61, leftX: 0.15, rightX: -0.14, shoulderZ: 0.09, arm: 0.25, belly: 0.24 },
  caretaker: {
    shoulderY: 0.62,
    leftX: 0.17,
    rightX: -0.14,
    shoulderZ: 0.09,
    arm: 0.24,
    belly: 0.2,
  },
  meterreader: {
    shoulderY: 0.75,
    leftX: 0.17,
    rightX: -0.13,
    shoulderZ: 0.1,
    arm: 0.27,
    belly: 0.24,
  },
  nurse: { shoulderY: 0.75, leftX: 0.02, rightX: -0.22, shoulderZ: -0.1, arm: 0.25, belly: 0.06 },
  student: {
    shoulderY: 0.73,
    leftX: -0.01,
    rightX: -0.24,
    shoulderZ: -0.06,
    arm: 0.28,
    belly: 0.03,
  },
  influencer: {
    shoulderY: 0.68,
    leftX: 0.17,
    rightX: -0.13,
    shoulderZ: 0.07,
    arm: 0.25,
    belly: 0.25,
  },
  musician: { shoulderY: 0.7, leftX: 0.13, rightX: -0.16, shoulderZ: 0.02, arm: 0.26, belly: 0.21 },
  techbro: { shoulderY: 0.76, leftX: 0.14, rightX: -0.15, shoulderZ: 0.09, arm: 0.27, belly: 0.2 },
  banker: { shoulderY: 0.75, leftX: 0.15, rightX: -0.13, shoulderZ: 0.03, arm: 0.29, belly: 0.16 },
};

export const COOK_STANCE = {
  /** Between his belly and the edge of the worktop. */
  bellyGap: 0.005,
  /** How far under his shoulder a worktop is easy: higher, and he wants the stool. */
  easyUnderShoulder: 0.225,
  /** How far past the edge a wrist is ever asked to go. */
  wristPast: 0.075,
  /** How far past the edge the knife comes down, */
  knifePast: 0.07,
  /** and how much of his arm, past what his belly takes up, is kept back from it. */
  knifeSpare: 0.04,
} as const;
