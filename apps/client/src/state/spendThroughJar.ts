/**
 * Paying for something in the world: the one route (ruling d2e08ae6).
 *
 * The Jar first writes down anything that moved the purse behind its back,
 * so its wallet holds what the purse holds; then `spend` debits the wallet,
 * writes the Trail line and moves the purse in one step. A refusal moves
 * nothing, and the caller grants nothing.
 */

import type { WalletClock } from '@roomate/sim';
import { useJar, type Earned } from './jar.ts';
import { useProfile } from './profile.ts';

export function spendThroughJar(amountMinor: number, note: string, at: WalletClock): Earned {
  useJar.getState().sync(useProfile.getState().coinsMinor, at);
  return useJar.getState().spend(amountMinor, note, at);
}
