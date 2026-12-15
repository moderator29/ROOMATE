/**
 * The comedy stings (`docs/design/COMEDY.md` §4: the catch, the fall, the
 * reveal, the sad trombone, the alarm), played from the one cue table
 * (`STING_CUES` in `packages/content`), the same sounds the pitch films use.
 * Controls stay silent; only the scene makes these.
 */

import { STING_CUES, type ComedySting } from '@roomate/content';
import { playCue } from './sound/player.ts';

export function playSting(sting: ComedySting): void {
  for (const hit of STING_CUES[sting]) {
    playCue(hit.sound, { gain: hit.gain ?? 1, delaySeconds: hit.at });
  }
}
