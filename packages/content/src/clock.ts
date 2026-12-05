/**
 * The sim clock's tuning. The rules that read these live in
 * `packages/sim/src/clock`; nothing here knows how a day is stepped.
 */

/** The four parts of a house day. Light, events and copy all key off these. */
export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';

export const CLOCK = {
  /**
   * Real seconds per sim hour. 90 puts a whole sim day in 36 real minutes,
   * so a demo session sees breakfast, dusk and a dark flat without waiting:
   * the clock chip ticks a sim minute every real second and a half, which is
   * slow enough to read and fast enough to feel like something is happening.
   */
  secondsPerSimHour: 90,
  /** Minutes in a sim day. Real minutes, so the clock chip reads like a clock. */
  minutesPerDay: 1440,
  /** A new raccoon arrives mid-morning, with the whole day in front of it. */
  startDay: 1,
  startHour: 9,
  /**
   * Phase boundaries, as the hour each phase begins. Night wraps midnight,
   * which is why it is last and why `nightStart` is the largest number.
   */
  phaseStart: {
    morning: 6,
    afternoon: 12,
    evening: 18,
    night: 22,
  },
} as const;

/** Player-facing name for each phase. Short, because it sits in a chip. */
export const PHASE_LABEL: Readonly<Record<DayPhase, string>> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  night: 'Night',
};
