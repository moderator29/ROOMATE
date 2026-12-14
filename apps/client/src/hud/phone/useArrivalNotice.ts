/**
 * A message lands while the player is doing something else.
 *
 * The phone buzzes through Lane 16's event table (`playEvent`, a world event,
 * so it may make a sound; the controls do not) and a short notice names who it is from. Not when the player is
 * already looking at that conversation, and never for a muted one: the
 * founder's own rule is not to overwhelm players with notifications.
 */

import { useEffect, useRef } from 'react';
import { t } from '@roomate/content';
import { findThread } from '@roomate/sim';
import { playEvent } from '../../audio/events.ts';
import { usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { useToasts } from '../../state/toasts.ts';
import { useContacts } from './useContacts.ts';

export function useArrivalNotice(): void {
  const arrival = usePhoneBook((s) => s.arrival);
  const contacts = useContacts();
  const seen = useRef(arrival?.seq ?? 0);

  useEffect(() => {
    if (arrival === null || arrival.seq <= seen.current) return;
    seen.current = arrival.seq;
    const name = contacts.find((contact) => contact.key === arrival.from)?.name ?? '';
    if (arrival.invite === true) {
      playEvent('message-arrives');
      useToasts.getState().push(t('phone.notice.invite', { name, group: arrival.text }));
      return;
    }
    const thread = findThread(usePhoneBook.getState().book, arrival.threadId);
    if (thread === undefined || thread.muted) return;
    const phone = usePhone.getState();
    const looking =
      phone.open &&
      phone.app === 'messages' &&
      phone.chat.kind === 'thread' &&
      phone.chat.id === arrival.threadId;
    if (looking) return;
    playEvent('message-arrives');
    const where =
      thread.kind === 'group' && thread.name !== null ? `${name} · ${thread.name}` : name;
    useToasts.getState().push(t('phone.notice', { name: where, text: arrival.text }));
  }, [arrival, contacts]);
}
