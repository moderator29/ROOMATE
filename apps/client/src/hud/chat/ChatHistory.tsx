/**
 * What has been said in the flat, newest at the bottom.
 *
 * Every line that is not yours carries its options button, so a mute or a
 * report is one tap from any line. It scrolls itself to the newest line,
 * unless the player has scrolled up to read something older.
 */

import { useEffect, useRef } from 'react';
import { Ellipsis } from '../../ui/icons/index.ts';
import { tc } from '@roomate/content';
import { IconButton } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { useNetStore } from '../../net/store.ts';
import { useChatStore } from './chatStore.ts';
import { nameOf, voiceLabel } from './names.ts';
import styles from './chat.module.css';

/** How close to the bottom counts as "reading the newest". */
const STUCK_PX = 48;

export function ChatHistory(): React.JSX.Element {
  const history = useChatStore((s) => s.history);
  const openPerson = useChatStore((s) => s.openPerson);
  const selfId = useNetStore((s) => s.selfId);
  const muted = useNetStore((s) => s.muted);
  // Read so a name change or a leaver redraws the names.
  useNetStore((s) => s.roommates);
  const list = useRef<HTMLOListElement>(null);
  const stuck = useRef(true);

  useEffect(() => {
    const element = list.current;
    if (element !== null && stuck.current) element.scrollTop = element.scrollHeight;
  }, [history]);

  const shown = history.filter((line) => !muted.includes(line.by));

  if (shown.length === 0) {
    return (
      <p className={styles.empty} data-testid="chat-history-empty">
        {tc('chat.empty')}
      </p>
    );
  }

  return (
    <ol
      className={styles.history}
      ref={list}
      onScroll={(event) => {
        const element = event.currentTarget;
        stuck.current = element.scrollHeight - element.scrollTop - element.clientHeight < STUCK_PX;
      }}
      aria-live="polite"
      data-testid="chat-history"
    >
      {shown.map((line) => {
        const mine = line.by === selfId;
        const name = nameOf(line.by);
        return (
          <li
            key={line.key}
            className={cx(styles.line, mine && styles.lineMine)}
            data-kind={line.kind}
            data-testid="chat-line"
          >
            <span className={styles.lineWords}>
              <span className={styles.lineName}>{name}</span>
              <span className={styles.lineText}>
                {line.kind === 'voice' ? voiceLabel(line.durationMs) : line.text}
              </span>
            </span>
            {mine ? null : (
              <IconButton
                icon={<Ellipsis size={18} aria-hidden />}
                label={tc('chat.who', { name })}
                onClick={() => openPerson(line.by)}
                testId="chat-line-options"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
