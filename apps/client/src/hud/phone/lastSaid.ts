/**
 * The last thing each roommate was heard to say.
 *
 * A bubble is gone in a few seconds, so Mates could only show a line if he
 * happened to be mid sentence. This keeps the newest one each. Nothing is
 * written for the list: before he has spoken, his line is his own reason for
 * what he is doing, the same one he would give out loud.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import {
  CHARACTERS,
  ROOMMATES,
  personalityVoice,
  reasonLines,
  type CharacterId,
  type GoalId,
} from '@roomate/content';
import { useGameStore, type Bubble } from '../../game/store.ts';

type Said = Readonly<Partial<Record<CharacterId, string>>>;

/** What was known, with every line in the air now on top. Same object back when nothing is new. */
export function hear(said: Said, bubbles: readonly Bubble[]): Said {
  let next = said;
  for (const { actorId, text } of bubbles) {
    const who = CHARACTERS.find((one) => one.id === actorId)?.id;
    if (who !== undefined && next[who] !== text) next = { ...next, [who]: text };
  }
  return next;
}

const useSaid = create<{ readonly said: Said }>(() => ({ said: {} }));

/** Mounted once, by the phone: it listens while the phone is away. */
export function useHearRoommates(): void {
  useEffect(
    () =>
      useGameStore.subscribe((now, before) => {
        if (now.bubbles === before.bubbles) return;
        const said = hear(useSaid.getState().said, now.bubbles);
        if (said !== useSaid.getState().said) useSaid.setState({ said });
      }),
    [],
  );
}

/** Why he is at it, in his own voice. */
export function ownReason(id: CharacterId, goal: GoalId | null): string | null {
  if (goal === null) return null;
  const lines = reasonLines(goal, 'habit') ?? [];
  const personality = ROOMMATES.find((one) => one.id === id)?.personality;
  if (personality === undefined || lines.length === 0) return null;
  return lines[personalityVoice(personality) % lines.length] ?? null;
}

export function useLastSaid(): Said {
  return useSaid((s) => s.said);
}
