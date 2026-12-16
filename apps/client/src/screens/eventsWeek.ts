/**
 * Where a sim day falls in the rent week the Events calendar draws.
 *
 * The calendar has one cell per day of the lease. Cell 1 is the week's first
 * sim day, which is day 1 only in week one: on day 10 of a seven-day lease
 * the cells stand for days 8 to 14, and a cell ticks when that day, not day
 * 1 to 7 of history, was finished (Lane F, wave 90).
 */

export interface RentWeek {
  /** Today's cell, 1 to the lease length. */
  readonly today: number;
  /** The sim day cell 1 stands for. */
  readonly start: number;
}

export function rentWeekOf(dayNow: number, leaseDays: number): RentWeek {
  const today = ((dayNow - 1) % leaseDays) + 1;
  return { today, start: dayNow - today + 1 };
}

/** The sim day a calendar cell stands for. */
export function cellDay(week: RentWeek, cell: number): number {
  return week.start + cell - 1;
}
