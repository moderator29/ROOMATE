/**
 * Which toasts still owe a timer, and which timers have outlived their toast.
 *
 * A toast must fade a fixed time after *it* arrived. The obvious effect —
 * clear every timer and set them all again whenever the list changes — makes
 * each new arrival restart the countdown of every toast already on screen, so
 * a steady trickle of messages leaves the first one up for ever. Keeping the
 * decision here, as a pure step over the ids already running, means a toast
 * keeps the one timer it was given.
 */

/** A toast only has to name itself for the timers to be worked out. */
export interface Timed {
  readonly id: number;
}

/** Timers to start, and timers to drop, to match `toasts`. */
export interface TimerWork {
  /** Ids that have no timer yet. */
  readonly start: readonly number[];
  /** Ids with a timer whose toast has gone. */
  readonly forget: readonly number[];
}

/** Compare the running timers with the toasts on screen. */
export function timerWork(scheduled: Iterable<number>, toasts: readonly Timed[]): TimerWork {
  const running = new Set(scheduled);
  const live = new Set(toasts.map((toast) => toast.id));
  const start: number[] = [];
  for (const toast of toasts) if (!running.has(toast.id)) start.push(toast.id);
  const forget: number[] = [];
  for (const id of running) if (!live.has(id)) forget.push(id);
  return { start, forget };
}
