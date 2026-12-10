/**
 * What the cat does to the people who live with it.
 *
 * The brief for this animal was never "a pet". It was a source of household
 * chaos that the other roommates suffer for, and that only works if the
 * suffering is attributed. So every bond the cat moves is scored from two
 * things the ledger actually holds: jobs somebody did beyond their share,
 * and pieces of chaos the owner answers for.
 *
 * It returns one entry per reason rather than one number per person, so the
 * Friends screen can name what moved a bond in the same way `BOND_MOVERS`
 * already does. Nothing here writes to `relationships.ts`: the deltas are
 * handed back for the caller to apply on top of `bondScore`.
 */

import { CAT, type CatBondMoverId, type CharacterId } from '@roomate/content';
import { catJobsOverShare, staleCatJobs, type CatLedger } from './jobs.js';

export interface CatBondDelta {
  /** Whose opinion of the viewer moved. */
  readonly with: CharacterId;
  readonly moverId: CatBondMoverId;
  /** Bond points, out of 100. Negative is worse. */
  readonly delta: number;
}

export interface CatBondInput {
  readonly ledger: CatLedger;
  /** Whose cat it is. */
  readonly ownerId: CharacterId;
  /** Whose bonds are being scored. */
  readonly viewerId: CharacterId;
  /** Everybody who lives in the flat, the viewer included. */
  readonly residents: readonly CharacterId[];
  /** Today, so a job left since yesterday counts. */
  readonly day: number;
}

/**
 * Every way the cat has moved the viewer's bonds.
 *
 * Three rules, and they are the whole of it:
 *
 * 1. **Doing the cat's jobs beyond your share wins people over.** Everybody
 *    in the flat notices, the owner included — he is oblivious, not blind.
 * 2. **The owner answers for the chaos.** Every raid, breakage, night of
 *    noise and day the cat spent under a bed costs a point between the owner
 *    and everybody else. If the viewer is the owner, it costs them with all
 *    of the others; if they are not, it costs them with the owner alone.
 * 3. **A job left overnight costs the owner too**, because it was his cat
 *    that left it and nobody else's turn to do it.
 *
 * Capped at `CAT.bond.floor` so a fortnight of neglect cannot bury a bond
 * on the cat's account alone. The budget is spent on the chaos first and
 * the left jobs second, so the worse reason is the one that still shows.
 */
export function catBondDeltas(input: CatBondInput): readonly CatBondDelta[] {
  const { ledger, ownerId, viewerId, residents, day } = input;
  const out: CatBondDelta[] = [];
  const over = catJobsOverShare(ledger, viewerId, residents);
  const earned = Math.round(over * CAT.bond.perCleanUpOverShare);
  const chaos = ledger.grievances * CAT.bond.perGrievance;
  const left = staleCatJobs(ledger, day).length * CAT.bond.perJobLeft;
  const viewerIsOwner = viewerId === ownerId;

  for (const other of residents) {
    if (other === viewerId) continue;
    if (earned > 0) {
      out.push({ with: other, moverId: 'cat-cleaned-up', delta: earned });
    }
    if (!viewerIsOwner && other !== ownerId) continue;

    /* Spend the floor on the chaos first, then on whatever is left lying. */
    const chaosDelta = Math.max(chaos, CAT.bond.floor);
    const leftDelta = Math.max(left, CAT.bond.floor - chaosDelta);
    if (chaosDelta < 0) {
      out.push({ with: other, moverId: 'cat-neglected', delta: chaosDelta });
    }
    if (leftDelta < 0) {
      out.push({ with: other, moverId: 'cat-job-left', delta: leftDelta });
    }
  }

  return out;
}

/** The deltas summed per person, for a caller that only wants the number. */
export function catBondTotals(deltas: readonly CatBondDelta[]): Readonly<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const entry of deltas) {
    out[entry.with] = (out[entry.with] ?? 0) + entry.delta;
  }
  return out;
}
