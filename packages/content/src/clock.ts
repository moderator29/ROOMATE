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
  /**
   * The most real time one frame may hand the simulation, in seconds.
   *
   * Two different jobs used to share one number, and it was set for the
   * first: a tab that has been hidden for ten minutes must not come back
   * and fast-forward the whole day in a single step. The loop now resets
   * its stopwatch when the tab becomes visible again, so the clamp is only
   * a guard against a stall, and it can be the generous number instead of
   * the tight one.
   *
   * What it costs: any real time beyond this in one frame is dropped, never
   * replayed, so below about four frames a second the clock runs slow. That
   * is a deliberate trade. Our floor is 30 fps on a mid-range Android, where
   * a frame is 33ms and nothing is clamped at all; only a software renderer
   * or a device far under the floor ever reaches this number, and on one of
   * those a day that runs slow is better than a day that jumps.
   */
  maxFrameSeconds: 0.25,
  /**
   * How much faster the clock runs while the player sleeps. A night in bed
   * was ten and a half real minutes of watching a raccoon lie down; at 12 it
   * is under a minute, and the morning still arrives on the clock chip.
   */
  sleepTimeScale: 12,
  /**
   * A new raccoon moves in after lunch, unless his day begins with
   * "Breakfast" (`comedy/breakfast.ts`), which has everybody up at eight and
   * counts as having met them.
   *
   * It used to be nine in the morning, which looked right on the clock chip
   * and was wrong for the game: the Freeloader sleeps until noon, a sleeping
   * raccoon cannot be greeted, and the opening quest — say hello to everyone
   * who lives here — was therefore impossible for the first twenty real
   * minutes of a session. Two in the afternoon is the first hour all three
   * are up: the Boss is working, the Bill-Payer is about, and the Freeloader
   * is awake and doing nothing, which is exactly who he is. It also leaves
   * ten sim hours before the day turns, so a first session still reaches the
   * evening and the day's recap.
   */
  startDay: 1,
  startHour: 14,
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
