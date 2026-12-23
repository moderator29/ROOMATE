/**
 * The flat's thread, read off the running game.
 *
 * One hook so that both the phone and the key that opens it read the same
 * messages from the same facts, and neither of them knows how a message is
 * decided — that is `flatThread.ts`, which is pure and tested.
 */

import { useEffect, useMemo } from 'react';
import { useGameStore } from '../../game/store.ts';
import { useMinute, useSteadyHousehold } from '../../game/steady.ts';
import { CHARACTERS, type CharacterId } from '@roomate/content';
import { keepLines, useFlatLog, type FlatLogLine } from '../../state/flatLog.ts';
import { flatThread, type FlatMessage } from './flatThread.ts';
import { useComedyView, type ChatPost } from '../../comedy/useComedyView.ts';

export function useFlatThread(): readonly FlatMessage[] {
  const clock = useMinute();
  const daysUntilRent = useGameStore((s) => s.daysUntilRent);
  const household = useSteadyHousehold();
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
        quest: quest === null ? null : { id: quest.id, nudge: quest.nudge },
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

  /* What was sent stays sent: the log keeps it after the fact stops holding. */
  const kept = useFlatLog((s) => s.lines);
  useEffect(() => {
    useFlatLog.getState().keep(own);
  }, [own]);
  const all = useMemo(() => fromLog(keepLines(kept, own)), [kept, own]);

  return useMemo(() => withBits(all, posts), [all, posts]);
}

/** Kept lines back as messages; a line from nobody the game knows is dropped. */
function fromLog(lines: readonly FlatLogLine[]): readonly FlatMessage[] {
  const out: FlatMessage[] = [];
  for (const line of lines) {
    const from: CharacterId | undefined = CHARACTERS.find((one) => one.id === line.from)?.id;
    if (from !== undefined) out.push({ ...line, from });
  }
  return out;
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
