/**
 * Asks for a late arrival's shaders a few at a time.
 *
 * Asking is not free: the page writes each shader out before the driver has
 * anything to build. The flat's late dressing is one arrival of some thirty
 * materials, each wanted solid and again for its fade, and asked for in one
 * go they stood the game still for more than a second on a slow machine.
 */

/** Asks for one thing's shaders; settles when the driver has built them. */
export type Build = () => Promise<void>;

/** Milliseconds of one frame spent asking. */
const BUDGET_MS = 4;

/**
 * Asks from the front of `queue` until this frame's share is spent, keeping
 * what was asked for in `asked`. True once the queue is empty. `atOnce` is
 * for a place still behind its door, where there is no frame to hold up.
 */
export function buildSome(
  queue: Build[],
  asked: Promise<void>[],
  now: number,
  atOnce: boolean,
): boolean {
  while (queue.length > 0) {
    const next = queue.shift();
    if (next !== undefined) asked.push(next());
    if (!atOnce && performance.now() - now > BUDGET_MS) return queue.length === 0;
  }
  return true;
}
