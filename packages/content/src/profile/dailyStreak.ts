/**
 * Real days played: one for each real day the player finishes a game day in
 * the flat while signed in. The count only goes up
 * (`packages/sim/src/streak/daily.ts`); the database keeps it.
 *
 * Six mileposts stand along it. Each has a reward, once, which only the
 * server may pay and only while its switch is on; the amounts are checked
 * against the migration that pays them by
 * `packages/sim/src/streak/daily.test.ts`. The game says a milepost is
 * reached, and says nothing of coins until they are in the wallet.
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
