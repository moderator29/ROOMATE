/**
 * The real-day streak: one kept day for each real day the player finishes a
 * game day in the flat while signed in.
 *
 * The rules live in `packages/sim/src/streak/daily.ts` and, for the copy that
 * pays, in `supabase/migrations/20261214230000_roomate_daily_streaks.sql`.
 * Both read their numbers from here; the migration's copy is checked against
 * this table by `packages/sim/src/streak/daily.test.ts`.
 */

export interface StreakMilestone {
  /** Days in a row. */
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
  /** Real days in a forgiveness week; one missed day in each is a rest day. */
  restWeekDays: 7,
  /** Days between changes of the saved time zone, so one day cannot become two. */
  zoneChangeDays: 7,
  /** The player's own evening, minutes past local midnight: an unkept day is at risk from here. */
  atRiskFromMinute: 18 * 60,
} as const;

/** How the game server counts a real day as played (`packages/sim/src/purse/played.ts`). */
export const PLAYED = {
  /** Minutes the server must have seen, when nothing it settled made the day played first. */
  minutesForADay: 10,
  /** The least real time between two that count. A shade under the client's own minute. */
  minuteSeconds: 55,
  /** How often a flat on screen says he is there, in seconds. */
  sayEverySeconds: 60,
  /**
   * Whether mileposts already behind a player when his old count is carried
   * over are paid. Off until it is known if the old wallet ever paid any.
   */
  payMilepostsCarriedOver: false as boolean,
} as const;
