/**
 * Every number the cat obeys.
 *
 * Priced against the economy that already exists: rent is 1,200 Coins every
 * seven days, a worked week brings in about 1,845, and the surplus after
 * rent is about 645. Illness is the comparison that matters — a remedy is
 * 60, the clinic is 420, being carried in is 560.
 *
 * The cat is deliberately cheaper than your own health and more expensive
 * than ignoring it feels:
 *
 * - **Keeping it properly costs about 119 Coins a week** — roughly one bag
 *   of food and one of litter. That is 18 per cent of the weekly surplus:
 *   felt every time you buy it, never the reason rent goes unpaid.
 * - **Letting it go wrong costs more.** A raided larder is 40 Coins of food
 *   gone and a wipe-down. A knocked-off thing that breaks is 35. A cat that
 *   is properly off its food is 240 at the vet, which is one and a half
 *   weeks of its own upkeep and still less than half the clinic's bill for
 *   a raccoon.
 * - **Doing nothing is never cheapest.** Two raids and a breakage in a week
 *   already beats the shopping, which is the lesson, and it arrives as a
 *   funny mess rather than a penalty screen.
 *
 * No currency symbol appears here and never may. Amounts are integers in
 * minor units through `coins()`.
 */

import { coins } from '../money.js';

export const CAT = {
  /* ------------------------------------------------------- the two meters */

  /**
   * What time does to a cat.
   *
   * `fed` empties in about 24 sim hours from full, so one feed a day and
   * nothing goes wrong. It starts asking at 40, which is about fourteen
   * hours after a feed, and raids the larder at 18, about nineteen. That
   * gap — five hours of being asked before anything is taken — is what
   * makes the raid fair rather than a tax on a busy morning.
   *
   * `content` empties in about forty hours, so a cat nobody plays with gets
   * bored on the second day rather than within the afternoon.
   */
  decay: { fedPerHour: 4.2, contentPerHour: 2.5 },

  /** Where the cat starts on the day it arrives: fed, and not yet bored. */
  start: { fed: 78, content: 70 },

  /** Both meters live in the same 0 to 100 range the needs do. */
  min: 0,
  max: 100,

  /** Below this `fed` it starts asking. About fourteen hours after a feed. */
  askBelow: 40,
  /** Below this `fed` it stops asking and helps itself. About nineteen. */
  raidBelow: 18,
  /** Below this `content` the cat goes looking for something to do to you. */
  boredBelow: 45,

  /* ---------------------------------------------------------------- care */

  /**
   * What looking after it is worth.
   *
   * A feed is 62 points, not 100: a cat that has eaten is not a cat that
   * will never eat again, and topping it up in the evening is a habit
   * rather than a chore you finish. Playing with it is the only thing that
   * moves `content` far, which is the point — the cat is not a meter you
   * can buy your way out of.
   */
  care: {
    feedFed: 62,
    feedContent: 10,
    playContent: 35,
    brushContent: 14,
  },

  /* ---------------------------------------------------------------- tray */

  /**
   * The tray, and the standing cost of nobody emptying it.
   *
   * It is used about every seven sim hours, so three or four times a day.
   * Four uses fills it, and from then on each use takes 3.8 points off how
   * clean the flat reads, capped at 24.
   *
   * Those two numbers are set by one requirement: by the time the cat itself
   * has had enough — `poorly.trayUsesAt`, ten uses, about two days past full
   * — the tray alone must have taken a flat that started at
   * `ECONOMY.startCleanliness` below `LIFE.risk.flatNoticeBelow`. That is
   * how a tray nobody empties ends up in the list of reasons somebody fell
   * ill: honestly, as the state of the flat, named by `illnessRisk` itself,
   * and never as a hidden roll. `pet.test.ts` holds that arithmetic.
   */
  tray: {
    everyMinutes: 420,
    fullAt: 4,
    penaltyPerUse: 3.8,
    penaltyMax: 24,
    /** Tray fills one bag of litter is good for. */
    fillsPerBag: 6,
  },

  /* -------------------------------------------------------------- poorly */

  /**
   * When the cat itself suffers, and the line we do not cross.
   *
   * It takes fourteen cumulative sim hours below a `fed` of 10, or ten uses
   * of a tray nobody has emptied. Both are long past the point the flat was
   * told. The worst state is `hiding`: quiet, off its food, under a bed.
   * There is no injury, no illness that gets worse, and no cat that dies.
   * It is never drawn distressed; the tell is that the mischief stops.
   *
   * Two ways out, as with a raccoon's own illness: the vet fixes it at once
   * for 240 Coins, or a day of feeding it and emptying the tray fixes it
   * for nothing. Paying is never the only door.
   */
  poorly: {
    fedBelow: 10,
    afterHours: 14,
    trayUsesAt: 10,
    recoverHours: 24,
  },

  /* --------------------------------------------------------------- money */

  price: {
    /** A bag of cat food, good for `portionsPerBag` feeds. */
    foodBag: coins(85),
    portionsPerBag: 8,
    /** A bag of litter. */
    litterBag: coins(45),
    /** Seeing somebody who knows what is wrong with it. */
    vet: coins(240),
    /** One thing knocked off a surface that did not survive it. */
    breakage: coins(35),
    /** What it got through when it raided the larder. */
    raidedFood: coins(40),
  },

  /**
   * How often a knocked-off thing actually breaks.
   *
   * Most of the time it is a pen. Sometimes it is the good mug. Rolled on
   * the cat's own seeded generator, so the same flat replays the same week.
   */
  breakChance: 0.35,

  /* ------------------------------------------------------------ grievance */

  /**
   * What the cat does to the people who live with it.
   *
   * Small numbers on purpose, against bond bands twenty points apart: the
   * cat moves a bond over a week, it does not decide one in an evening.
   * `perCleanUpOverShare` is worth twice what one piece of chaos costs, so
   * a flat that pulls together over a badly kept cat still ends up warmer
   * than it started. The floor stops a fortnight of neglect burying a bond
   * on its own.
   */
  bond: {
    /** Per job you cleared beyond your fair share of them. */
    perCleanUpOverShare: 2,
    /** Per piece of chaos the owner answers for. */
    perGrievance: -1,
    /** Per job of the cat's still sitting there a day later. */
    perJobLeft: -1,
    staleAfterDays: 1,
    /** Worst the cat alone can do to a bond, however long it is ignored. */
    floor: -24,
  },
} as const;

/**
 * What a week of keeping the cat properly costs, in minor units.
 *
 * Worked out rather than written down, so retuning the bags or the tray
 * moves the figure with it. One feed a day, and the tray emptied whenever
 * it fills.
 */
export function catWeeklyUpkeepMinor(): number {
  const feedsPerWeek = 7;
  const trayUsesPerWeek = (7 * 24 * 60) / CAT.tray.everyMinutes;
  const fillsPerWeek = trayUsesPerWeek / CAT.tray.fullAt;
  const food = (feedsPerWeek / CAT.price.portionsPerBag) * CAT.price.foodBag;
  const litter = (fillsPerWeek / CAT.tray.fillsPerBag) * CAT.price.litterBag;
  return Math.round(food + litter);
}
