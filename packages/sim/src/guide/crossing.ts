/**
 * What to say at a crossing. Where the lights rule it, the figure on the pole
 * is the answer, read off the same function the pole is (`signalAt`), so the
 * guide cannot say cross while the figure is red.
 *
 * The flashing figure means finish, not start, so to somebody still on the
 * kerb it is a wait.
 */

import { signalAt } from '../road/signal.js';

/** `look`: the lights rule this crossing and nobody has said what time they keep. */
export type CrossingSays = 'go' | 'wait' | 'look';

/**
 * `junction` is the signalled junction that rules the crossing, or null for a
 * plain zebra, where the traffic gives way. `seconds` is the street's own
 * signal clock.
 */
export function crossingSays(junction: string | null, seconds: number | null): CrossingSays {
  if (junction === null) return 'go';
  if (seconds === null) return 'look';
  return signalAt(junction, seconds).walk === 'walk' ? 'go' : 'wait';
}
