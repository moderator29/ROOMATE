/**
 * "Never smooth.": the stamp a comedy beat earns when it breaks the calm.
 *
 * The motto's last words, briefly stamped in the brand's type at the edge
 * of the screen. It is rare on purpose: at most one in `stampGapMs`, and
 * only `stampsPerVisit` in one visit, so the line stays a punchline rather
 * than a pattern. Anything that breaks the calm may ask (`breakTheCalm`);
 * the rule here decides whether it is answered.
 *
 * Silent: the stamp is a look, never a sound. The sting that set it off is
 * the scene's, and it has already played.
 */

import { create } from 'zustand';
import { MOTTO_TIMING } from '@roomate/content';
import { motionMs } from '../ui/motion.ts';

export type StampPhase = 'in' | 'out';

export interface StampState {
  /** The stamp on screen, or null. `id` restarts the landing on a new one. */
  readonly stamp: { readonly id: number; readonly phase: StampPhase } | null;
}

export const useMottoStamp = create<StampState>(() => ({ stamp: null }));

/** Whether a stamp may land now, given when the earlier ones of this visit landed. */
export function mayStamp(earlier: readonly number[], now: number): boolean {
  if (earlier.length >= MOTTO_TIMING.stampsPerVisit) return false;
  const last = earlier.at(-1);
  return last === undefined || now - last >= MOTTO_TIMING.stampGapMs;
}

/** Page-clock times of this visit's stamps. */
const landed: number[] = [];
let nextId = 1;
let holdTimer = 0;
let leaveTimer = 0;

/**
 * A comedy beat has broken the calm. Stamps "Never smooth." if the rule
 * allows one now; returns whether it did. `holdMs` stretches the hold for
 * a slowed review run, as the comedy harness's pace does.
 */
export function breakTheCalm(holdMs: number = MOTTO_TIMING.stampHoldMs): boolean {
  const now = performance.now();
  if (useMottoStamp.getState().stamp !== null || !mayStamp(landed, now)) return false;
  landed.push(now);
  const id = nextId++;
  useMottoStamp.setState({ stamp: { id, phase: 'in' } });
  window.clearTimeout(holdTimer);
  window.clearTimeout(leaveTimer);
  holdTimer = window.setTimeout(() => {
    useMottoStamp.setState({ stamp: { id, phase: 'out' } });
    leaveTimer = window.setTimeout(() => {
      useMottoStamp.setState({ stamp: null });
    }, motionMs('--motion-smooth'));
  }, holdMs);
  return true;
}

/** Takes the stamp off at once: the flat closing, or the comedy stopping. */
export function clearStamp(): void {
  window.clearTimeout(holdTimer);
  window.clearTimeout(leaveTimer);
  useMottoStamp.setState({ stamp: null });
}

/**
 * When the last chaos beat landed in a clip's replay, in page time.
 *
 * A replay never raises the stamp on the screen (the clip is the point),
 * but the clip itself carries it: the recorder reads this and inks "Never
 * smooth." onto the frames that follow a sting, and only those.
 */
let clipStingAt = Number.NEGATIVE_INFINITY;

export function markClipSting(now: number = performance.now()): void {
  clipStingAt = now;
}

export function lastClipSting(): number {
  return clipStingAt;
}
