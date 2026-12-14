/**
 * The Messages app: the list, a conversation, starting one, and the flat's
 * own news. Which of them is open lives in the phone store (`chat`), so a
 * notice tapped elsewhere can open the phone straight onto a conversation.
 */

import { useEffect, useState } from 'react';
import { usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import type { FlatMessage } from './flatThread.ts';
import type { Contact } from './contacts.ts';
import { Conversation } from './Conversation.tsx';
import { FlatNews } from './FlatNews.tsx';
import { GroupInvite } from './GroupInvite.tsx';
import { NewChat } from './NewChat.tsx';
import { NewGroup } from './NewGroup.tsx';
import { ThreadList } from './ThreadList.tsx';

export interface MessagesProps {
  readonly flat: readonly FlatMessage[];
  readonly flatUnread: number;
  readonly contacts: readonly Contact[];
}

/**
 * The device's time, ticking once a second while a typing mark is live, so
 * the mark goes away when it lapses rather than at the next message.
 */
function useNow(): number {
  const typing = usePhoneBook((s) => s.typing);
  const [now, setNow] = useState(() => Date.now());
  const live = Object.values(typing).some((until) => until > now);
  useEffect(() => {
    if (!live) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [live]);
  useEffect(() => setNow(Date.now()), [typing]);
  return now;
}

export function Messages({ flat, flatUnread, contacts }: MessagesProps): React.JSX.Element {
  const chat = usePhone((s) => s.chat);
  const now = useNow();

  switch (chat.kind) {
    case 'thread':
      return <Conversation threadId={chat.id} contacts={contacts} now={now} />;
    case 'new':
      return <NewChat contacts={contacts} />;
    case 'group':
      return <NewGroup contacts={contacts} />;
    case 'invite':
      return <GroupInvite threadId={chat.id} contacts={contacts} />;
    case 'flat':
      return <FlatNews thread={flat} />;
    case 'list':
      return (
        <ThreadList
          contacts={contacts}
          flatUnread={flatUnread}
          flatLatest={flat[flat.length - 1]?.text ?? null}
          now={now}
        />
      );
  }
}
