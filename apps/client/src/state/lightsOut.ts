/**
 * The end of a sim day, and the card that is read before bed.
 *
 * The sim decides what the card says: `wrapDay` in
 * `packages/sim/src/profile/wrap.ts` takes the day's facts and returns a
 * mood and a list of typed lines, and `packages/content` turns each line
 * into words. Nothing in this file writes a sentence or a rule — it gathers
 * the facts the day produced and hands them over.
 *
 * It also closes the day on the profile, because a day ending is the one
 * moment where the player's run, their experience and their lifetime
 * counters all move: the streak is touched, the day's score is paid as
 * experience, and what the day earned is added to the counters the
 * Mileposts read. That happens once per day and survives a reload, because
 * the day it last happened for is in the save file.
 */

import { ECONOMY } from '@roomate/content';
import { levelFor, wrapDay, type DayFacts, type DayWrap, type Txn } from '@roomate/sim';
import type { Streak } from '@roomate/sim';
import type { DaySummary, LedgerLine } from './dayRecap.ts';

/**
 * What the card needs of the player: the experience they have and the run
 * they are on. Named rather than the whole profile, so this module does not
 * go stale every time the save file grows a field.
 */
export interface DayPlayer {
  readonly xp: number;
  readonly streak: Streak;
}

/**
 * The day's jar movements, as ledger entries the sim can read.
 *
 * The flat keeps one household jar and reports its movements as a signed
 * amount, a label for the player and a kind for us. A movement in is money
 * earned and a movement out is money spent, except the rent, which the card
 * is allowed to call rent.
 *
 * It reads the kind, never the label: the label is a sentence a player sees
 * and may be reworded or translated, and keying a rule on it meant any such
 * wording change would silently turn every rent payment into ordinary
 * spending and change what this card says.
 */
export function txnsFor(day: number, lines: readonly LedgerLine[]): readonly Txn[] {
  let balance = 0;
  return lines.map((line, index) => {
    balance += line.amount;
    const incoming = line.amount > 0;
    return {
      id: index + 1,
      kind: incoming ? 'earn' : line.kind === 'rent' ? 'rent' : 'spend',
      amountMinor: Math.abs(line.amount),
      balanceAfter: balance,
      day,
      minuteOfDay: line.minute,
      counterparty: '',
      note: line.label,
    };
  });
}

/**
 * What the day was, in the shape `wrapDay` asks for.
 *
 * `friendsSeen` is nought: the flat counts who was in the room, not who was
 * spoken to, and a card that said "spoke to three of the others" on a day
 * nobody said anything would be a card that lies. It arrives when greeting
 * is counted.
 */
export function factsFor(
  summary: DaySummary,
  profile: DayPlayer,
  xpGained: number,
  levelledUp: boolean,
): DayFacts {
  return {
    day: summary.day,
    ledger: txnsFor(summary.day, summary.ledger),
    balanceMinor: summary.balanceEnd,
    choresDone: summary.choresDone,
    friendsSeen: 0,
    xpGained,
    progress: { xp: profile.xp, shownLevel: levelFor(profile.xp) },
    streak: profile.streak,
    rentMinor: ECONOMY.rentAmount,
    rentInDays: summary.daysUntilRent,
    levelledUp,
  };
}

/** The card for a finished day, from the profile as it stands after it. */
export function wrapFor(
  summary: DaySummary,
  profile: DayPlayer,
  xpGained: number,
  levelledUp: boolean,
): DayWrap {
  return wrapDay(factsFor(summary, profile, xpGained, levelledUp));
}
