/**
 * What a Spell costs, how fast trouble builds, and what it is worth.
 *
 * Every number the life rules read is here, and every one of them is priced
 * against the economy that already exists: rent is 1,200 Coins every seven
 * days, a new tenant starts with 250, and a sensibly worked week brings in
 * about 1,845. That makes a day of work worth about 264 and the weekly
 * surplus after rent about 645.
 *
 * The two chapters are priced off those figures on purpose:
 *
 * - **A night out is quoted before anybody commits**: 100 Coins alone, 175
 *   with one roommate, 250 with both — the door for each head, a round for
 *   everybody who came, and the ride home. Even the biggest night, with a
 *   second round bought, comes to 340, which is still inside one week's
 *   surplus. A careful raccoon goes out every week and never feels it.
 * - **Catching an illness early costs 60.** Letting it run to the clinic
 *   costs 420, and being carted off costs 560 plus two days of work. Early
 *   is seven times cheaper than late, which is the whole lesson, and even
 *   the worst case is about a week and a half of surplus — it hurts, and it
 *   is not a dead end.
 *
 * No currency symbol appears here and never may. Amounts are integers in
 * minor units through `coins()`.
 */

import { coins } from '../money.js';

export const LIFE = {
  /* ------------------------------------------------------------- illness */

  /**
   * How illness builds.
   *
   * Risk is a weighted sum of things the player can see on their own HUD:
   * going hungry, never sleeping, never washing, and a flat nobody cleans.
   * Each contributes its weight in full when that cause is at its worst, so
   * one neglected need alone never reaches the warning line — it takes two
   * to go off-colour, which is what makes the warning fair.
   */
  risk: {
    /** Below this need value a cause starts counting at all. */
    noticeBelow: 40,
    /** At or below this value a cause counts for its whole weight. */
    worstAt: 5,
    weights: { hunger: 0.3, hygiene: 0.3, energy: 0.22, flat: 0.18 },
    /** Flat cleanliness below this starts counting towards the `flat` cause. */
    flatNoticeBelow: 50,
    /** A warning card from here up. */
    warnAt: 0.45,
    /** Off-colour from here up, once a day has turned. */
    startAt: 0.7,
  },

  /** What the remedies and the clinic cost. */
  price: {
    /** A sachet off the shelf, taken while it is still only a sniffle. */
    remedy: coins(60),
    /** The clinic's bill for seeing you properly. */
    clinic: coins(420),
    /** The bill when you were carried in rather than walking in. */
    carried: coins(560),
    /** A bowl of something hot, made by somebody else. */
    soup: coins(18),
  },

  /* ------------------------------------------------------------ the night */

  /** What a night out quotes before anybody commits to it. */
  night: {
    /** On the door, per raccoon going. */
    door: coins(45),
    /** One round, per raccoon who came. */
    round: coins(30),
    /** The ride home, shared, charged once. */
    rideHome: coins(25),
    /** Most raccoons you can take with you. */
    maxCompany: 2,
    /** Bond points for each roommate who came out with you. */
    bondPerGuest: 6,
  },

  /* --------------------------------------------------------------- shared */

  /** What one day of somebody's absence lands on the raccoons left behind. */
  burden: {
    /** Rent is split evenly between the raccoons in the flat. */
    shares: 3,
  },

  /** Looking after somebody is worth this, whoever does it. */
  care: {
    /** Bond for the roommate who turned up, per act of looking after. */
    bondPerAct: 5,
    /** Bond off everybody when a whole Spell passed and nobody helped. */
    bondIfAlone: -8,
    /**
     * Bond off every roommate when the flat had to cover a bill the raccoon
     * could not pay. Smaller than looking after somebody is worth, so a
     * flat that nursed you through it still ends the week ahead.
     */
    bondIfCovered: -4,
  },
} as const;

/**
 * One raccoon's share of the rent for one day.
 *
 * Worked out here rather than written down, so retuning the rent moves the
 * burden with it. Integer minor units, rounded once.
 */
export function dailyRentShareMinor(rentAmountMinor: number, everyDays: number): number {
  return Math.round(rentAmountMinor / everyDays / LIFE.burden.shares);
}
