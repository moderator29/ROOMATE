/**
 * Real days played: one for each real day the player finishes a game day in
 * the flat. The count only goes up
 * (`packages/sim/src/streak/daily.ts`).
 *
 * Six mileposts stand along it. The amounts are what the game server is to
 * pay into the purse, once each, when its switch is on; nothing in the
 * browser or in this count pays them, and the card names no coins.
 */

export interface StreakMilestone {
  /** Days played, in all. */
  readonly days: number;
  /** Paid once, through the wallet, in integer minor units. */
  readonly rewardMinor: number;
}

export const DAILY_STREAK = {
  /** Paid once each, the first time the count reaches them. */
  milestones: [
    { days: 3, rewardMinor: 1_500 },
    { days: 7, rewardMinor: 4_000 },
    { days: 14, rewardMinor: 9_000 },
    { days: 30, rewardMinor: 20_000 },
    { days: 60, rewardMinor: 45_000 },
    { days: 100, rewardMinor: 80_000 },
  ] satisfies readonly StreakMilestone[],
  /** Days between changes of the saved time zone, so one day cannot become two. */
  zoneChangeDays: 7,
  /** Read by the chip's evening ring, which nothing lights any more; it goes with the ring. */
  atRiskFromMinute: 18 * 60,
} as const;

/** What the card says of each, by days played. Never of coins. */
export const MILEPOST_LINES: Readonly<Record<number, string>> = {
  3: 'They have stopped asking who you are.',
  7: 'A week. The sofa knows your shape.',
  14: 'Two weeks. You get blamed by name now.',
  30: 'A month. Somebody labelled your mug. Wrongly.',
  60: 'Two months. Even the pigeon nods at you.',
  100: 'A hundred days. You are basically a wall.',
};
