/**
 * The cast answer their phones.
 *
 * A roommate on a thread's `awaiting` list owes the player's latest message
 * a look. While the flat has him awake he picks the phone up after a
 * moment, reads it (the player sees "Read"), types (the player sees the
 * typing mark) and answers in his own voice — `planReply` in the
 * simulation decides all of that from a seed. While the flat has him asleep
 * nothing happens at all: the message sits delivered until he wakes, which
 * is the whole point of reading presence off the flat instead of faking it.
 *
 * The plan is held only in timers. `awaiting` is saved with the thread, so
 * a reload in the middle of a reply plans it again rather than losing it.
 */

import { useEffect } from 'react';
import { contactId, contactKind, createRng, planReply, seedFromString } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { castPresence } from './contacts.ts';

/** Timers by `thread|who`, shared so two mounted phones never answer twice. */
const planned = new Map<string, number[]>();
/** Slots whose roommate has already read: the answer is coming whatever happens next. */
const committed = new Set<string>();

function cancel(slot: string): void {
  for (const timer of planned.get(slot) ?? []) window.clearTimeout(timer);
  planned.delete(slot);
  committed.delete(slot);
}

export function useCastReplies(): void {
  const threads = usePhoneBook((s) => s.book.threads);
  const cast = useGameStore((s) => s.roommates);

  useEffect(() => {
    const awake = new Set(
      cast.filter((mate) => castPresence(mate.doing) === 'online').map((mate) => `cast:${mate.id}`),
    );
    const wanted = new Set<string>();

    for (const thread of threads) {
      const lastOwn = [...thread.messages].reverse().find((m) => m.from === 'me');
      if (lastOwn === undefined) continue;
      let order = 0;
      for (const who of thread.awaiting) {
        if (contactKind(who) !== 'cast' || !awake.has(who)) continue;
        const slot = `${thread.id}|${who}`;
        wanted.add(slot);
        const position = order;
        order += 1;
        if (planned.has(slot)) continue;
        const rng = createRng(seedFromString(`${thread.id}|${lastOwn.id}|${who}`));
        const { plan } = planReply(rng, contactId(who), lastOwn.text, position);
        const store = usePhoneBook.getState;
        const timers: number[] = [];
        const replyId = `c-${lastOwn.id}-${contactId(who)}`;
        timers.push(
          window.setTimeout(() => {
            committed.add(slot);
            store().castLooked(thread.id, who);
            if (plan.text !== null) store().castTyping(who, Date.now() + plan.typingMs);
          }, plan.readAfterMs),
        );
        if (plan.text !== null) {
          const text = plan.text;
          timers.push(
            window.setTimeout(() => {
              planned.delete(slot);
              committed.delete(slot);
              store().castReply(thread.id, who, replyId, text);
            }, plan.readAfterMs + plan.typingMs),
          );
        } else {
          timers.push(
            window.setTimeout(() => {
              planned.delete(slot);
              committed.delete(slot);
            }, plan.readAfterMs),
          );
        }
        planned.set(slot, timers);
      }
    }

    /* Someone fell asleep or left mid-plan: drop it; it is planned again on waking. */
    for (const slot of [...planned.keys()]) {
      if (!wanted.has(slot) && !committed.has(slot)) cancel(slot);
    }
  }, [threads, cast]);

  useEffect(
    () => () => {
      /* An answer already being typed still lands: the store outlives this hook. */
      for (const slot of [...planned.keys()]) if (!committed.has(slot)) cancel(slot);
    },
    [],
  );
}
