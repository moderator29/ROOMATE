/**
 * The numbers every at-work rule reads. The rules are in
 * `packages/sim/src/atwork`; nothing there holds a number of its own.
 */

import { NIGHT_WEEK } from '../nightlife/programme.js';

/**
 * The sim week, which is Lane 13's: the nightlife programme and the rota
 * must agree on which day is a Friday, or the club's door is staffed on the
 * wrong night.
 */
export const WORK_WEEK = {
  /** Days in a week. */
  days: NIGHT_WEEK.names.length,
  /** The weekday move-in day (sim day 1) falls on, Monday being 0. */
  firstWeekday: NIGHT_WEEK.firstWeekday,
  names: NIGHT_WEEK.names,
} as const;
export const AT_WORK = {
  /**
   * Minutes before a shift that a worker is on their way in, in their own
   * clothes: long enough for the crowd to put them on the pavement, short
   * enough that nobody is seen walking to work for half the morning.
   */
  commuteMinutes: 30,
  /**
   * How far a shift may run outside its post's open hours: an hour to set
   * up before the doors open, and an hour to close down after they shut.
   */
  setUpMinutes: 60,
  closeDownMinutes: 60,
  /**
   * The step the rota audit sweeps a week at. Every shift and break in the
   * tables starts and ends on a multiple of it, so nothing falls between
   * two samples.
   */
  auditStepMinutes: 5,
} as const;
