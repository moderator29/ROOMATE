/**
 * What the dealer will pay to take a vehicle back.
 *
 * This is a *quote*, shown before the player agrees, because finding out
 * what a sale was worth after it has happened is not a confirmation. The
 * sale itself is still `sellVehicle` in `packages/sim/src/transit/owning.ts`
 * and this never moves a coin.
 *
 * It is the one piece of arithmetic in this lane that mirrors a rule rather
 * than reading it, because the sim has no quote to ask. That is a drift
 * waiting to happen, so `saleValue.test.ts` holds the two to each other: it
 * sells one of every kind through the sim and fails the moment a sale pays
 * anything other than what was quoted. Lane W has been asked for a quote to
 * call instead; this goes the day it arrives.
 */

import { GARAGE } from '@roomate/content';

export function saleValueMinor(paidMinor: number): number {
  return Math.max(1, Math.floor(paidMinor * GARAGE.resaleShare));
}
