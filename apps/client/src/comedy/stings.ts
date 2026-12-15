/**
 * The comedy stings (`docs/design/COMEDY.md` §4: the catch, the fall, the
 * reveal, the sad trombone, the alarm), played from the game's own
 * recordings until Systems' sting family lands. The seam is this one table:
 * when the family arrives, each row points at its own file and nothing
 * else changes. Controls stay silent; only the scene makes these.
 */

import type { ComedySting } from '@roomate/content';
import { playSound } from '../audio/bus.ts';
import type { SoundId } from '../audio/sounds.ts';

const STINGS: Readonly<Record<ComedySting, { readonly id: SoundId; readonly rate: number }>> = {
  catch: { id: 'storyBeat', rate: 1.35 },
  fall: { id: 'clatter', rate: 0.9 },
  reveal: { id: 'storyArrive', rate: 1.1 },
  trombone: { id: 'daySoft', rate: 0.7 },
  alarm: { id: 'alarm', rate: 1 },
};

export function playSting(sting: ComedySting): void {
  const { id, rate } = STINGS[sting];
  playSound(id, { rate });
}
