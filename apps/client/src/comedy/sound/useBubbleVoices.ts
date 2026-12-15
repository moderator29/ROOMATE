/**
 * Every speech bubble in the flat gets its speaker's babble: the flat's own
 * lines and a comedy bit's, as each one appears (`hud/SpeechLayer.tsx`).
 * A thought is a soft hum, a shout is louder and higher, a question rises.
 * A flatmate across the flat is quieter than one beside the player.
 */

import { useEffect, useRef } from 'react';
import { SPEECH_TIMING, VOICES, type CharacterId } from '@roomate/content';
import type { Bubble } from '../../game/store.ts';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';
import { isSelf } from '../names.ts';
import { speak } from './player.ts';
import { moodOf, panOf } from './timeline.ts';
import { hearingAt } from './useSceneSound.ts';
import { LOCAL_SPEAKER } from '../../scene/acting/castActing.ts';

/** A bubble older than this when first seen is not spoken: it was up before we listened. */
const FRESH_MS = 800;

/** Whose voice a bubble's actor speaks in: a flatmate's own, or the player's raccoon's. */
export function voiceOf(actorId: string, own: CharacterId): CharacterId {
  if (actorId === '' || actorId === 'local' || isSelf(actorId)) return own;
  return actorId in VOICES ? (actorId as CharacterId) : own;
}

/** The key a speaker's mouth is found by: the player's own raccoon is always `LOCAL_SPEAKER`. */
export function speakerKey(actorId: string): string {
  return actorId === '' || actorId === 'local' || isSelf(actorId) ? LOCAL_SPEAKER : actorId;
}

export function useBubbleVoices(bubbles: readonly (Bubble & { readonly holdMs?: number })[]): void {
  const heard = useRef(new Set<number>());
  useEffect(() => {
    const now = performance.now();
    const own = useProfile.getState().characterId;
    const live = new Set<number>();
    for (const bubble of bubbles) {
      live.add(bubble.id);
      if (heard.current.has(bubble.id)) continue;
      heard.current.add(bubble.id);
      if (now - bubble.bornAt > FRESH_MS) continue;
      const who = voiceOf(bubble.actorId, own);
      const agent = useGameStore.getState().agents.find((one) => one.id === bubble.actorId);
      speak({
        who,
        text: bubble.text,
        tone: bubble.tone,
        mood: moodOf(bubble.text, bubble.tone, null),
        maxSeconds: (bubble.holdMs ?? SPEECH_TIMING.holdSeconds * 1000) / 1000,
        gain: agent === undefined ? 1 : Math.max(0.35, hearingAt(agent.x, agent.z)),
        pan: agent === undefined ? 0 : panOf(who),
        actorId: speakerKey(bubble.actorId),
      });
    }
    /* Forget the ones that have gone, so the set never grows past what is on screen. */
    for (const id of heard.current) if (!live.has(id)) heard.current.delete(id);
  }, [bubbles]);
}
