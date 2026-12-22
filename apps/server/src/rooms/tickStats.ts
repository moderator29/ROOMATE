/**
 * How long the rooms' ticks are taking, across this whole process.
 *
 * Two clock reads a tick, added to three numbers. It exists because "can a
 * process hold more rooms" is a question about tick time, and a question
 * nobody can answer about a server that does not measure it. `GET /health`
 * reports it; `tools/load` reads it before and after a run.
 */

interface Window {
  ticks: number;
  totalMs: number;
  maxMs: number;
}

const window: Window = { ticks: 0, totalMs: 0, maxMs: 0 };

/** Note one tick's duration, in milliseconds. */
export function noteTick(ms: number): void {
  window.ticks += 1;
  window.totalMs += ms;
  if (ms > window.maxMs) window.maxMs = ms;
}

export interface TickReport {
  readonly ticks: number;
  readonly meanMs: number;
  readonly maxMs: number;
}

/** The ticks since the last reset. */
export function tickReport(): TickReport {
  return {
    ticks: window.ticks,
    meanMs: window.ticks === 0 ? 0 : window.totalMs / window.ticks,
    maxMs: window.maxMs,
  };
}

export function resetTicks(): void {
  window.ticks = 0;
  window.totalMs = 0;
  window.maxMs = 0;
}
