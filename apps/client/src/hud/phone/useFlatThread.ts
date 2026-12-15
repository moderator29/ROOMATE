/**
 * The flat's thread, read off the running game.
 *
 * One hook so that both the phone and the key that opens it read the same
 * messages from the same facts, and neither of them knows how a message is
 * decided — that is `flatThread.ts`, which is pure and tested.
 */

import { useMemo } from 'react';
import { useGameStore } from '../../game/store.ts';
import { CHARACTERS } from '@roomate/content';
import { flatThread, type FlatMessage } from './flatThread.ts';
import { useComedyView, type ChatPost } from '../../comedy/useComedyView.ts';

export function useFlatThread(): readonly FlatMessage[] {
  const clock = useGameStore((s) => s.clock);
  const daysUntilRent = useGameStore((s) => s.daysUntilRent);
  const household = useGameStore((s) => s.household);
  const quest = useGameStore((s) => s.quest);
  const roommates = useGameStore((s) => s.roommates);

  /* The flat chat tells each bit again, from a flatmate who was there. */
  const posts = useComedyView((s) => s.chat);

  const own = useMemo(
    () =>
      flatThread({
        day: clock.day,
        minuteOfDay: clock.minuteOfDay,
        daysUntilRent,
        cleanliness: household.cleanliness,
        choresDone: household.choresDone,
        questCondition: quest?.condition ?? null,
        roommates: roommates.map((mate) => mate.id),
      }),
    [
      clock.day,
      clock.minuteOfDay,
      daysUntilRent,
      household.cleanliness,
      household.choresDone,
      quest,
      roommates,
    ],
  );

  return useMemo(() => withBits(own, posts), [own, posts]);
}

/** The thread with the bits' posts in it, in the order they were sent. */
export function withBits(
  own: readonly FlatMessage[],
  posts: readonly ChatPost[],
): readonly FlatMessage[] {
  if (posts.length === 0) return own;
  const told: FlatMessage[] = [];
  for (const post of posts) {
    const from = CHARACTERS.find((one) => one.id === post.from);
    if (from === undefined) continue;
    told.push({ id: post.id, from: from.id, text: post.text, minute: post.minute, day: post.day });
  }
  return [...own, ...told].sort((a, b) => a.day - b.day || a.minute - b.minute);
}
