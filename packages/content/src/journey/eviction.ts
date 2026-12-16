/**
 * The eviction ladder, as numbers.
 *
 * Rent already falls, already charges a late fee and already leaves a day
 * unsettled when the jar is short — `packages/sim/src/economy/household.ts`
 * does all of that. What it has never had is a consequence with a face on
 * it. This is the tuning behind that face: how patient the landlord starts,
 * what each missed rent day costs him, and the two lines he crosses.
 *
 * Patience is the only new number in the run, and it is bounded, so a run
 * can be read off it: a hundred is a landlord who has never had to knock,
 * nought is one who is at the door with the paperwork.
 */

export const EVICTION = {
  /** Patience a lease opens with. */
  startPatience: 100,
  patienceMin: 0,
  patienceMax: 100,
  /**
   * Lost for each rent day that passes unpaid. 25 puts the first miss at
   * "warned" (75), the second at the notice (50), the third at final (25).
   */
  patiencePerMissedDay: 25,
  /** At or below this he serves the notice in person. */
  noticeAt: 70,
  /** At or below this the next missed day ends the run. */
  finalAt: 25,
  /** Days of quiet after a notice, before he will knock again. */
  cooldownDays: 2,
} as const;

/** How far up the ladder a tenant is. Read, never stored. */
export type EvictionStage = 'clear' | 'warned' | 'notice' | 'final';
