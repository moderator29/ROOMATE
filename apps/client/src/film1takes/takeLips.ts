/**
 * A take's mouths: each voiced raccoon's lip flap from the take's own
 * lines (`MeetSlotTake.voices`) at the take's own second, so a slot take
 * moves its mouths where the mix will put the voice.
 */

import type { CharacterId, TakeVoice } from '@roomate/content';
import { levelAt, type VoiceEnvelope } from '../scene/face/lipFlap.ts';
import type { Motion } from '../scene/motion.ts';
import { filmSeconds } from '../film1/clock.ts';

type Lips = ReadonlyMap<string, VoiceEnvelope>;

/** How loud `who` is speaking at take second `t`, 0 to 1. */
export function takeTalkAt(
  lips: Lips | null,
  voices: readonly TakeVoice[],
  who: CharacterId,
  t: number,
): number {
  if (lips === null) return 0;
  for (const voice of voices) {
    if (voice.who !== who || t < voice.at) continue;
    const envelope = lips.get(voice.id);
    if (envelope === undefined) continue;
    const level = levelAt(envelope, t - voice.at);
    if (level > 0) return level;
  }
  return 0;
}

/** Writes this frame's mouth onto a raccoon's motion. */
export function actTake(
  lips: Lips | null,
  voices: readonly TakeVoice[],
): (id: CharacterId, motion: Motion) => void {
  return (id, motion) => {
    motion.talk = takeTalkAt(lips, voices, id, filmSeconds());
  };
}
