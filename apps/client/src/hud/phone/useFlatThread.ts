/**
 * The flat's thread, read off the running game.
 *
 * One hook so that both the phone and the key that opens it read the same
 * messages from the same facts, and neither of them knows how a message is
 * decided — that is `flatThread.ts`, which is pure and tested.
 */

import { useMemo } from 'react';
import { useGameStore } from '../../game/store.ts';
import { flatThread, type FlatMessage } from './flatThread.ts';

export function useFlatThread(): readonly FlatMessage[] {
  const clock = useGameStore((s) => s.clock);
  const daysUntilRent = useGameStore((s) => s.daysUntilRent);
  const household = useGameStore((s) => s.household);
  const quest = useGameStore((s) => s.quest);
  const roommates = useGameStore((s) => s.roommates);

  return useMemo(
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
}
