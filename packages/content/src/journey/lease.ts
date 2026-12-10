/**
 * The lease: how long a run is.
 *
 * The founder's board carries "Day 7 / 30" under the raccoon's portrait, and
 * `docs/BUILD_SPEC.md` scores a run over a thirty-day lease. Rent still falls
 * every `ECONOMY.rentEveryDays`, so a lease is four rent days and a bit —
 * which is what makes the thirtieth day worth reaching.
 *
 * Tuning, so it lives here and not in a screen or a rule.
 */

export const LEASE = {
  /** Days in a run. The denominator in "Day 7 / 30". */
  days: 30,
} as const;
