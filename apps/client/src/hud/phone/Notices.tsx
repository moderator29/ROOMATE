/**
 * Notices: what happened while the player was busy, newest first. Each line
 * came from a real event (`state/notices.ts`); the list is read-only.
 */

import { useEffect } from 'react';
import { CalendarCheck, Coins, MessageSquare, UserPlus } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { useNotices, type NoticeKind } from '../../state/notices.ts';
import { messageTime } from './when.ts';
import styles from './notices.module.css';

const ICON = { size: 18, strokeWidth: 2, 'aria-hidden': true } as const;

const KIND_ICON: Record<NoticeKind, React.JSX.Element> = {
  message: <MessageSquare {...ICON} />,
  invite: <UserPlus {...ICON} />,
  streak: <CalendarCheck {...ICON} />,
  reward: <Coins {...ICON} />,
};

export function Notices(): React.JSX.Element {
  const items = useNotices((s) => s.items);
  const markSeen = useNotices((s) => s.markSeen);

  /* Looking at the list is seeing it, including anything that lands while open. */
  useEffect(() => {
    markSeen();
  }, [items, markSeen]);

  if (items.length === 0) {
    return (
      <p className={styles.empty} data-testid="phone-notices-empty">
        {t('phone.notices.empty')}
      </p>
    );
  }

  const now = Date.now();
  return (
    <ul className={styles.list} data-testid="phone-notices">
      {items.map((item) => (
        <li key={item.id} className={styles.row} data-kind={item.kind}>
          <span className={styles.icon}>{KIND_ICON[item.kind]}</span>
          <span className={styles.text}>{item.text}</span>
          <span className={styles.when}>{messageTime(item.at, now)}</span>
        </li>
      ))}
    </ul>
  );
}
