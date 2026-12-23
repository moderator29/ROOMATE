import { prefersReducedMotion } from './useReducedMotion.ts';

/**
 * Touch feedback, mapped by what the interaction means rather than by a
 * number at the call site.
 *
 * iOS Safari has no `navigator.vibrate`, so this is a bonus on Android and
 * never a requirement: everything degrades to silence with no branch at the
 * call site. A player who asked for reduced motion, or who turned haptics
 * off in Settings, gets none either.
 *
 * Patterns are short on purpose. A buzz longer than about 40ms stops reading
 * as a button answering back and starts reading as a phone ringing.
 */

export type HapticKind =
  /** A control acknowledging a touch: a button, a tab, a chip. */
  | 'tap'
  /** A choice landing: a tile selected, a toggle flipped. */
  | 'select'
  /** Something good completed: a chore finished, a purchase made. */
  | 'confirm'
  /** Backing out: a sheet dismissed, a choice undone. */
  | 'cancel'
  /** Refused, or broken. The only double buzz in ordinary use. */
  | 'error'
  /** Worth noticing but not wrong: rent is close, a need is low. */
  | 'warning'
  /** Coins arriving. Deliberately the lightest thing in the set. */
  | 'coin'
  /** A goal or a level: the one celebratory pattern. */
  | 'goal'
  /** A panel opening, a panel closing. */
  | 'open'
  | 'close'
  /** Time passing: the hour turning over. Lighter than a tap. */
  | 'tick'
  /** The stick crossing into a run: one touch, barely there. */
  | 'edge';

/** The one table. Tuning numbers live here, never at a call site. */
const PATTERN: Readonly<Record<HapticKind, readonly number[]>> = {
  tap: [10],
  select: [14],
  confirm: [0, 16, 36, 22],
  cancel: [12],
  error: [0, 28, 60, 28],
  warning: [0, 18, 46, 18],
  coin: [6],
  goal: [0, 20, 50, 14, 34, 30],
  open: [8],
  close: [6],
  tick: [8, 40, 8],
  edge: [7],
};

const STORAGE_KEY = 'roomate.haptics';

function readEnabled(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    // A browser with no storage still buzzes; it just will not remember.
    return true;
  }
}

let enabled: boolean | null = null;

/** Whether haptics are switched on. Remembered between visits. */
export function hapticsEnabled(): boolean {
  enabled ??= readEnabled();
  return enabled;
}

/** The Settings toggle calls this. Persisted, so it survives a reload. */
export function setHapticsEnabled(next: boolean): void {
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
  } catch {
    // Nothing to do: the setting simply will not survive the visit.
  }
}

/** True when a buzz would actually reach the player. */
export function hapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

/** Fire the pattern that belongs to this kind of interaction. */
export function haptic(kind: HapticKind): void {
  tap(PATTERN[kind]);
}

/**
 * A raw buzz. Kept because the HUD and the pickers already call it, and
 * because `haptic` is written in terms of it. Prefer `haptic(kind)` in new
 * code: it keeps the patterns in one table.
 */
export function tap(pattern: number | readonly number[] = 10): void {
  if (prefersReducedMotion()) return;
  if (!hapticsEnabled()) return;
  /*
   * A browser refuses to vibrate before the player has touched the page, and
   * Chromium logs that refusal as a console *error*. On a device it is
   * harmless — nothing could have asked for a buzz before the first touch —
   * but a programmatic click in a test fires one on every run and dirties a
   * console CLAUDE.md section 9 asks to be clean. So: no gesture yet, no
   * attempt. `userActivation` is absent on Safari, where the whole API is
   * absent too, so an unknown answer is treated as "go ahead".
   */
  if (navigator.userActivation?.hasBeenActive === false) return;
  const vibrate = navigator.vibrate?.bind(navigator);
  if (!vibrate) return;
  // Some browsers reject a pattern they dislike by throwing rather than
  // returning false, and a dropped buzz must never break an interaction.
  try {
    vibrate(pattern as number | number[]);
  } catch {
    // Silence is the correct degradation.
  }
}
