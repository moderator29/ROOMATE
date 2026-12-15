/**
 * The flat's news, as a pinned thread in Messages.
 *
 * Read-only on purpose: nobody wrote these, the flat did. Every bubble in it is the
 * flat telling the truth about itself — rent, the state of the place, the
 * job that is open, the chores that got done — and the hour on it is the
 * hour a flatmate would have sent it, not the moment the phone was opened.
 */

import { MessageSquare } from '../../ui/icons/index.ts';
import { getCharacter, t } from '@roomate/content';
import { formatClock } from '@roomate/sim';
import { EmptyState } from '../../ui/index.ts';
import type { FlatMessage } from './flatThread.ts';
import styles from './phone.module.css';

export interface FlatNewsProps {
  readonly thread: readonly FlatMessage[];
}

export function FlatNews({ thread }: FlatNewsProps): React.JSX.Element {
  if (thread.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare size={40} strokeWidth={2} />}
        title={t('phone.thread.flat')}
        line={t('phone.thread.empty')}
        testId="phone-thread-empty"
      />
    );
  }

  return (
    <div className={styles.thread} data-testid="phone-thread">
      <p className={styles.threadLine}>{t('phone.thread.flat.line')}</p>
      {thread.map((message) => {
        const who = getCharacter(message.from);
        return (
          <article key={message.id} className={styles.message} data-testid="phone-message">
            <span className={styles.who}>{who.name}</span>
            <p className={styles.bubble}>{message.text}</p>
            <span className={styles.when}>
              {formatClock({ day: message.day, minuteOfDay: message.minute })}
            </span>
          </article>
        );
      })}
    </div>
  );
}
