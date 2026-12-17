/**
 * The "last played" mark behind the ten-day rule.
 *
 * Kept in this browser only: the rule is about this browser. Refreshed once
 * a minute while the game is open and visible, and read once on start
 * (`session.ts`). Storage that refuses to work counts as a fresh mark, so a
 * private window is never signed out for having no memory.
 */

import { ACCOUNT_TUNING } from '@roomate/content';

const KEY = 'roomate.auth.lastActive';

export function readLastActive(): number | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : Number.NaN;
  } catch {
    return null;
  }
}

export function markActive(now: number = Date.now()): void {
  try {
    window.localStorage.setItem(KEY, String(now));
  } catch {
    /* Storage refused: the ten-day rule simply cannot run here. */
  }
}

export function clearActive(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* Nothing to clear. */
  }
}

let beat: number | null = null;

/** Keeps the mark fresh while the page is visible. Safe to call twice. */
export function startActivityBeat(): void {
  if (beat !== null) return;
  markActive();
  beat = window.setInterval(() => {
    if (document.visibilityState === 'visible') markActive();
  }, ACCOUNT_TUNING.activityBeatSeconds * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') markActive();
  });
}
