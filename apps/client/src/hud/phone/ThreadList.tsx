/**
 * Every conversation, newest first, with the flat's news pinned on top.
 *
 * Two ways in, both on top where the thumb is: a new chat with one person
 * (gold, the one important action) and a new group.
 */

import { BellOff, Home, MessageSquarePlus, UsersRound } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { lastMessage, unreadIn, type PhoneThread } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { tap } from '../../ui/index.ts';
import { isTyping, usePhoneBook } from '../../state/phoneBook.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { usePhone } from '../../state/phone.ts';
import { ContactAvatar } from './ContactAvatar.tsx';
import type { Contact } from './contacts.ts';
import { messageTime } from './when.ts';
import styles from './messages.module.css';

export interface ThreadListProps {
  readonly contacts: readonly Contact[];
  /** The flat's news: how many unread, and its newest line. */
  readonly flatUnread: number;
  readonly flatLatest: string | null;
  readonly now: number;
}

function threadName(thread: PhoneThread, byKey: ReadonlyMap<string, Contact>): string {
  if (thread.name !== null) return thread.name;
  const key = thread.members[0];
  return key === undefined ? '' : (byKey.get(key)?.name ?? '');
}

export function ThreadList({
  contacts,
  flatUnread,
  flatLatest,
  now,
}: ThreadListProps): React.JSX.Element {
  const threads = usePhoneBook((s) => s.book.threads);
  const typing = usePhoneBook((s) => s.typing);
  const openChat = usePhone((s) => s.openChat);
  const invites = usePhoneBook((s) => s.invites);
  const answerInvite = usePhoneBook((s) => s.answerInvite);
  const net = useNet();
  const byKey = new Map(contacts.map((contact) => [contact.key, contact] as const));

  return (
    <div className={styles.scroll} data-testid="phone-threads">
      {invites.map((invite) => (
        <section key={invite.threadId} className={styles.inviteCard} data-testid="phone-invite">
          <span className={styles.inviteHead}>
            <ContactAvatar contact={null} group />
            <span className={styles.text}>
              <span className={styles.name}>{invite.name}</span>
              <span className={styles.line}>
                {t('phone.invite.card', { name: byKey.get(invite.by)?.name ?? '' })}
              </span>
            </span>
          </span>
          <span className={styles.inviteButtons}>
            <button
              type="button"
              className={cx(styles.action, styles.actionPrimary)}
              onClick={() => {
                tap();
                answerInvite(invite.threadId, true, net.connection);
              }}
              data-testid="phone-invite-join"
            >
              {t('phone.invite.join')}
            </button>
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                tap();
                answerInvite(invite.threadId, false, net.connection);
              }}
              data-testid="phone-invite-decline"
            >
              {t('phone.invite.decline')}
            </button>
          </span>
        </section>
      ))}
      <div className={styles.actions}>
        <button
          type="button"
          className={cx(styles.action, styles.actionPrimary)}
          onClick={() => {
            tap();
            openChat({ kind: 'new' });
          }}
          data-testid="phone-new-chat"
        >
          <MessageSquarePlus size={18} strokeWidth={2} aria-hidden />
          {t('phone.msgs.new')}
        </button>
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            tap();
            openChat({ kind: 'group' });
          }}
          data-testid="phone-new-group"
        >
          <UsersRound size={18} strokeWidth={2} aria-hidden />
          {t('phone.msgs.group')}
        </button>
      </div>

      <div className={styles.list}>
        <button
          type="button"
          className={styles.row}
          onClick={() => {
            tap();
            openChat({ kind: 'flat' });
          }}
          data-testid="phone-thread-flat"
        >
          <span className={styles.avatar}>
            <Home size={18} strokeWidth={2} aria-hidden />
          </span>
          <span className={styles.text}>
            <span className={styles.name}>{t('phone.thread.flat')}</span>
            <span className={styles.line}>{flatLatest ?? t('phone.msgs.flat.preview')}</span>
          </span>
          <span className={styles.side}>
            {flatUnread > 0 ? (
              <span className={styles.unread} data-testid="phone-unread">
                {flatUnread}
              </span>
            ) : null}
          </span>
        </button>

        {threads.map((thread) => {
          const last = lastMessage(thread);
          const unread = unreadIn(thread);
          const first = thread.members[0];
          const contact = first === undefined ? null : (byKey.get(first) ?? null);
          const someoneTyping = thread.members.some((key) => isTyping(typing, key, now));
          const preview = someoneTyping
            ? t('phone.presence.typing')
            : last === undefined
              ? t('phone.thread.start')
              : last.from === 'me'
                ? t('phone.msgs.you', { text: last.text })
                : last.text;
          return (
            <button
              key={thread.id}
              type="button"
              className={styles.row}
              onClick={() => {
                tap();
                openChat({ kind: 'thread', id: thread.id });
              }}
              data-testid="phone-thread-row"
            >
              <ContactAvatar contact={contact} group={thread.kind === 'group'} />
              <span className={styles.text}>
                <span className={styles.name}>{threadName(thread, byKey)}</span>
                <span className={cx(styles.line, someoneTyping && styles.lineTyping)}>
                  {preview}
                </span>
              </span>
              <span className={styles.side}>
                {last === undefined ? null : <span>{messageTime(last.at, now)}</span>}
                {thread.muted ? (
                  <BellOff size={16} strokeWidth={2} aria-label={t('phone.thread.unmute')} />
                ) : unread > 0 ? (
                  <span className={styles.unread} aria-label={t('phone.unread', { count: unread })}>
                    {unread}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      {threads.length === 0 ? <p className={styles.note}>{t('phone.msgs.empty')}</p> : null}
    </div>
  );
}
