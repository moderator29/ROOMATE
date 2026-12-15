/**
 * One conversation: the history, who is typing, and a compose bar that
 * sends.
 *
 * Every mark under the player's own bubbles is reported, never assumed —
 * "Delivered" when the server handed it over (or the roommate's phone in
 * the flat got it), "Read" when the other side looked. A message that did
 * not go says why and offers to go again.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCheck, Clock3, SendHorizontal } from '../../ui/icons/index.ts';
import { PHONE_CHAT, t } from '@roomate/content';
import {
  contactKind,
  findThread,
  hasEnded,
  type MessageStatus,
  type PhoneMessage,
} from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { feedback } from '../../ui/index.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { usePhone } from '../../state/phone.ts';
import { isTyping, usePhoneBook, type SendFailure } from '../../state/phoneBook.ts';
import { canReach, type Contact } from './contacts.ts';
import { messageTime } from './when.ts';
import styles from './messages.module.css';

const STATUS_LABEL: Readonly<Record<Exclude<MessageStatus, 'failed'>, string>> = {
  sending: t('phone.status.sending'),
  sent: t('phone.status.sent'),
  delivered: t('phone.status.delivered'),
  read: t('phone.status.read'),
};

const FAILURE: Partial<Readonly<Record<SendFailure, string>>> = {
  offline: t('phone.fail.offline'),
  timeout: t('phone.fail.timeout'),
  gone: t('phone.fail.gone'),
  closed: t('phone.fail.closed'),
  link: t('phone.fail.link'),
  unkind: t('phone.fail.unkind'),
  'too-soon': t('phone.fail.soon'),
};

/** Show the characters left once the message is this close to the limit. */
const COUNT_FROM = 20;

function StatusIcon({ status }: { readonly status: MessageStatus }): React.JSX.Element {
  const props = { size: 14, strokeWidth: 2.6, 'aria-hidden': true } as const;
  if (status === 'sending') return <Clock3 {...props} />;
  if (status === 'sent') return <Check {...props} />;
  return <CheckCheck {...props} />;
}

export interface ConversationProps {
  readonly threadId: string;
  readonly contacts: readonly Contact[];
  readonly now: number;
}

export function Conversation({
  threadId,
  contacts,
  now,
}: ConversationProps): React.JSX.Element | null {
  const net = useNet();
  const thread = usePhoneBook((s) => findThread(s.book, threadId));
  const typing = usePhoneBook((s) => s.typing);
  const failures = usePhoneBook((s) => s.failures);
  const send = usePhoneBook((s) => s.send);
  const retry = usePhoneBook((s) => s.retry);
  const read = usePhoneBook((s) => s.read);
  const setComposing = usePhone((s) => s.setComposing);
  const [draft, setDraft] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const lastTypingMark = useRef(0);

  const sender = net.connection;
  const count = thread?.messages.length ?? 0;
  const newest = thread?.messages[count - 1]?.at ?? 0;

  /* Open is read: on arrival, and again whenever something new lands while open. */
  useEffect(() => {
    read(threadId, net.connection);
  }, [threadId, newest, read, net]);

  const members = thread?.members ?? [];
  const byKey = new Map(contacts.map((contact) => [contact.key, contact] as const));
  const typers = members.filter((key) => isTyping(typing, key, now));

  /* Keep the newest line in sight as messages and typing marks arrive. */
  useLayoutEffect(() => {
    const box = scroller.current;
    if (box !== null) box.scrollTop = box.scrollHeight;
  }, [count, typers.length]);

  useEffect(() => () => setComposing(false), [setComposing]);

  if (thread === undefined) return null;

  const direct = thread.kind === 'direct' ? (byKey.get(members[0] ?? 'cast:none') ?? null) : null;
  const toPlayer = thread.kind === 'direct' && members.some((key) => contactKind(key) === 'player');
  const ended = hasEnded(thread);
  const reachable = ended ? false : direct === null ? true : canReach(direct);
  const notice = ended
    ? t('phone.group.left')
    : direct === null
      ? null
      : direct.presence === 'asleep'
        ? t('phone.thread.asleep', { name: direct.name })
        : direct.presence === 'offline' || direct.presence === 'away'
          ? t('phone.thread.offline', { name: direct.name })
          : null;
  const left = PHONE_CHAT.maxChars - draft.length;
  const canSend = draft.trim().length > 0 && left >= 0 && reachable;

  const submit = (): void => {
    if (!canSend) return;
    if (send(threadId, draft, sender)) {
      feedback('confirm');
      setDraft('');
    }
  };

  const bubble = (message: PhoneMessage): React.JSX.Element => {
    const mine = message.from === 'me';
    const author = mine ? null : byKey.get(message.from);
    const failed = message.status === 'failed';
    return (
      <article
        key={message.id}
        className={cx(styles.msg, mine && styles.msgMine, failed && styles.msgFailed)}
        data-testid={mine ? 'phone-msg-mine' : 'phone-msg-theirs'}
      >
        {thread.kind === 'group' && !mine ? (
          <span className={styles.from}>{author?.name ?? ''}</span>
        ) : null}
        <p className={styles.bubble}>{message.text}</p>
        {failed ? (
          <button
            type="button"
            className={styles.retry}
            onClick={() => {
              feedback('select');
              retry(threadId, message.id, sender);
            }}
            data-testid="phone-msg-retry"
          >
            <AlertCircle size={16} strokeWidth={2} aria-hidden />
            {FAILURE[failures[message.id] ?? 'timeout'] ?? t('phone.fail.retry')}
          </button>
        ) : (
          <span
            className={cx(styles.meta, mine && message.status === 'read' && styles.metaRead)}
            data-testid={mine ? 'phone-msg-status' : undefined}
            data-status={mine ? message.status : undefined}
          >
            {messageTime(message.at, now)}
            {mine ? (
              <>
                <StatusIcon status={message.status} />
                <span>{STATUS_LABEL[message.status]}</span>
              </>
            ) : null}
          </span>
        )}
      </article>
    );
  };

  return (
    <div className={styles.fill} data-testid="phone-conversation">
      <div className={styles.scroll} ref={scroller}>
        {notice === null ? null : <p className={styles.notice}>{notice}</p>}
        {thread.messages.length === 0 ? (
          <p className={styles.notice}>{t('phone.thread.start')}</p>
        ) : null}
        <div className={styles.msgs}>
          {thread.messages.map(bubble)}
          {typers.length > 0 ? (
            <div className={styles.msg} data-testid="phone-typing">
              {thread.kind === 'group' ? (
                <span className={styles.from}>
                  {byKey.get(typers[0] ?? 'cast:none')?.name ?? ''}
                </span>
              ) : null}
              <span className={styles.typing} aria-label={t('phone.presence.typing')} role="status">
                <span />
                <span />
                <span />
              </span>
            </div>
          ) : null}
        </div>
      </div>
      <form
        className={styles.compose}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          className={styles.field}
          value={draft}
          maxLength={PHONE_CHAT.maxChars}
          enterKeyHint="send"
          autoComplete="off"
          disabled={!reachable}
          placeholder={
            reachable
              ? t('phone.compose.field', { name: direct?.name ?? thread.name ?? '' })
              : ended
                ? t('phone.group.left')
                : t('phone.compose.closed')
          }
          aria-label={t('phone.compose.field', { name: direct?.name ?? thread.name ?? '' })}
          onFocus={() => setComposing(true)}
          onBlur={() => setComposing(false)}
          onChange={(event) => {
            setDraft(event.target.value);
            const them = members[0];
            if (!toPlayer || them === undefined || event.target.value.length === 0) return;
            const stamp = Date.now();
            if (stamp - lastTypingMark.current < PHONE_CHAT.typingEveryMs) return;
            lastTypingMark.current = stamp;
            net.connection.sendDmTyping(them.slice('player:'.length));
          }}
          data-testid="phone-compose"
        />
        {left <= COUNT_FROM ? (
          <span className={styles.count} aria-live="polite">
            {t('phone.compose.left', { count: left })}
          </span>
        ) : null}
        <button
          type="submit"
          className={styles.send}
          disabled={!canSend}
          aria-label={t('phone.compose.send')}
          data-testid="phone-send"
        >
          <SendHorizontal size={18} strokeWidth={2} aria-hidden />
        </button>
      </form>
    </div>
  );
}
