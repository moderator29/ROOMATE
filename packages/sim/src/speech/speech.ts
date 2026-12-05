/**
 * Choosing what a raccoon says.
 *
 * The lines are content; this picks one with the seeded RNG so two clients
 * watching the same flat hear the same roommate say the same thing.
 */

import { SPEECH, type NeedKey, type SpeechTrigger } from '@roomate/content';
import { pick, type RngState } from '../core/rng.js';

export interface SpeechPick {
  readonly rng: RngState;
  /** Undefined when nothing is written for that trigger. */
  readonly line: string | undefined;
}

export function pickLine(rng: RngState, trigger: SpeechTrigger, need?: NeedKey): SpeechPick {
  const set =
    SPEECH.find((s) => s.trigger === trigger && s.need === need) ??
    SPEECH.find((s) => s.trigger === trigger && s.need === undefined);
  if (!set) return { rng, line: undefined };
  const picked = pick(rng, set.lines);
  return { rng: picked.state, line: picked.value };
}
