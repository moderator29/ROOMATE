/**
 * What all late arrivals together may take of one frame.
 *
 * Every arrival spreads its own work over frames, a few milliseconds in each.
 * The flat's dressing lands some thirty pieces at a time, and thirty small
 * shares in one frame were a second in which the game stood still. So there
 * is one share, and whoever finds it spent waits for the next frame.
 *
 * Long frames give more: at five milliseconds each, a page drawn twice a
 * second took a minute and a half to dress a flat, and nobody feels thirty
 * more in half a second.
 *
 * None of it goes to a frame that answers a finger: a press has the machine
 * to itself for a moment, and the plant can wait.
 */

const SHARE_MS = { least: 5, most: 40, ofFrame: 0.12 } as const;
/** How long after a press nobody works. */
const PRESS_MS = 120;

let frame = -1;
let frameAt = Number.POSITIVE_INFINITY;
let share: number = SHARE_MS.least;
let spent = 0;
let pressedAt = Number.NEGATIVE_INFINITY;

if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    () => {
      pressedAt = performance.now();
    },
    { capture: true, passive: true },
  );
}

/** Whether anything is left of this frame's share. `current` is the renderer's own frame number. */
export function shareLeft(current: number): boolean {
  const now = performance.now();
  if (current !== frame) {
    share = Math.min(SHARE_MS.most, Math.max(SHARE_MS.least, (now - frameAt) * SHARE_MS.ofFrame));
    frame = current;
    frameAt = now;
    spent = 0;
  }
  return spent < share && now - pressedAt >= PRESS_MS;
}

/** Does a piece of work and counts it against the share. */
export function fromShare<T>(work: () => T): T {
  const from = performance.now();
  const done = work();
  spent += performance.now() - from;
  return done;
}
