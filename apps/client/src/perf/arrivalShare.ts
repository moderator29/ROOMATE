/**
 * What all late arrivals together may take of one frame.
 *
 * Every arrival spreads its own work over frames, a few milliseconds in each.
 * The flat's dressing lands some thirty pieces at a time, and thirty small
 * shares in one frame were a second in which the game stood still. So there
 * is one share, and whoever finds it spent waits for the next frame.
 *
 * None of it goes to a frame that answers a finger: a press has the machine
 * to itself for a moment, and the plant can wait.
 */

const SHARE_MS = 5;
/** How long after a press nobody works. */
const PRESS_MS = 120;

let frame = -1;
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
  if (current !== frame) {
    frame = current;
    spent = 0;
  }
  return spent < SHARE_MS && performance.now() - pressedAt >= PRESS_MS;
}

/** Does a piece of work and counts it against the share. */
export function fromShare<T>(work: () => T): T {
  const from = performance.now();
  const done = work();
  spent += performance.now() - from;
  return done;
}
