/**
 * The film's mouths: each voiced raccoon's lip flap read from his take's
 * envelope (`/assets/voiceover/lips.json`, `pnpm voiceover:lips`) at the
 * film's own second, so the mouth and the mixed voice share one clock.
 */

import { useEffect, useState } from 'react';
import { MEET_LINES, type CharacterId } from '@roomate/content';
import { levelAt, voiceTakeLips, type VoiceEnvelope } from '../scene/face/lipFlap.ts';
import type { Motion } from '../scene/motion.ts';
import { filmSeconds } from './clock.ts';
import { waitFor } from './loading.ts';

type Lips = ReadonlyMap<string, VoiceEnvelope>;

/** The envelopes, once fetched; the set counts as loading until they are in. */
export function useFilmLips(): Lips | null {
  const [lips, setLips] = useState<Lips | null>(null);
  useEffect(() => {
    let live = true;
    const stop = waitFor(() => live && lips === null);
    void voiceTakeLips().then((found) => {
      if (live) setLips(found);
    });
    return () => {
      live = false;
      stop();
    };
  }, [lips]);
  return lips;
}

/** How loud `who` is speaking at film second `t`, 0 to 1. */
export function talkAt(lips: Lips | null, who: CharacterId, t: number): number {
  if (lips === null) return 0;
  for (const line of MEET_LINES) {
    if (line.who !== who || t < line.at) continue;
    const envelope = lips.get(line.id);
    if (envelope === undefined) continue;
    const level = levelAt(envelope, t - line.at);
    if (level > 0) return level;
  }
  return 0;
}

/** Writes this frame's mouth onto a raccoon's motion. */
export function actWithLips(lips: Lips | null): (id: CharacterId, motion: Motion) => void {
  return (id, motion) => {
    motion.talk = talkAt(lips, id, filmSeconds());
  };
}
