/**
 * Mates, on the phone: Messages and Notices first, then the people and what
 * is on tonight.
 *
 * The two lists are the phone's own. They stand here until the Mates place
 * carries them as its first two sections (`places-sheet-contract.md`).
 */

import { Bell, ChevronRight, MessageSquare, Users } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { tap } from '../../ui/index.ts';
import type { PhoneApp } from '../../state/phone.ts';
import { Tonight } from './Tonight.tsx';
import styles from './phone.module.css';

export interface MatesHomeProps {
  readonly unread: number;
  readonly unseen: number;
  readonly onOpen: (app: PhoneApp) => void;
  readonly onPeople: () => void;
}

export function MatesHome({ unread, unseen, onOpen, onPeople }: MatesHomeProps): React.JSX.Element {
  const rows = [
    {
      id: 'messages',
      icon: MessageSquare,
      word: t('phone.app.messages'),
      count: unread,
      said: t('phone.unread', { count: unread }),
      go: () => {
        onOpen('messages');
      },
    },
    {
      id: 'notices',
      icon: Bell,
      word: t('phone.app.notices'),
      count: unseen,
      said: t('phone.notices.unseen', { count: unseen }),
      go: () => {
        onOpen('notices');
      },
    },
    {
      id: 'people',
      icon: Users,
      word: t('phone.mates.people'),
      count: 0,
      said: '',
      go: onPeople,
    },
  ] as const;

  return (
    <>
      <ul className={styles.mates} data-testid="phone-mates">
        {rows.map(({ id, icon: Icon, word, count, said, go }) => (
          <li key={id}>
            <button
              type="button"
              className={styles.mateRow}
              onClick={() => {
                tap();
                go();
              }}
              data-testid={`phone-app-${id}`}
            >
              <span className={styles.mateIcon}>
                <Icon size={20} aria-hidden />
              </span>
              <span className={styles.mateWord}>{word}</span>
              {count > 0 ? (
                <span
                  className={styles.mateCount}
                  aria-label={said}
                  data-testid={`phone-${id}-count`}
                >
                  {count}
                </span>
              ) : null}
              <ChevronRight className={styles.mateChevron} size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <Tonight />
    </>
  );
}
