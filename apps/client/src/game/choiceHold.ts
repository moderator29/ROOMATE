/**
 * Alone, a comedy bit waiting on the player's answer holds the flat's
 * clock: while its setup is read, and for `readMs` once the sheet is up.
 * The desk's in-character timeout runs on the flat's clock, so it only
 * starts counting once the player has had that long to read (COM-150).
 *
 * The setup's own hold is capped at `readMs` too, so a sheet that never
 * shows cannot hold the flat for ever.
 */

export interface ChoiceHold {
  /** When the waiting bit was first seen, in page milliseconds. */
  readonly seenMs: number | null;
  /** When its sheet opened. */
  readonly openedMs: number | null;
}

export const NO_CHOICE_HOLD: ChoiceHold = { seenMs: null, openedMs: null };

export interface ChoiceHoldStep {
  readonly hold: ChoiceHold;
  /** True while the flat's clock must stand still. */
  readonly held: boolean;
}

export function stepChoiceHold(
  hold: ChoiceHold,
  waiting: boolean,
  sheetUp: boolean,
  nowMs: number,
  readMs: number,
): ChoiceHoldStep {
  if (!waiting) return { hold: NO_CHOICE_HOLD, held: false };
  const seenMs = hold.seenMs ?? nowMs;
  if (!sheetUp) {
    const next = { seenMs, openedMs: hold.openedMs };
    return { hold: next, held: hold.openedMs === null && nowMs - seenMs < readMs };
  }
  const openedMs = hold.openedMs ?? nowMs;
  return { hold: { seenMs, openedMs }, held: nowMs - openedMs < readMs };
}
