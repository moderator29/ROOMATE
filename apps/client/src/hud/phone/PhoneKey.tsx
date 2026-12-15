/**
 * The key that gets the phone out, in the top strip.
 *
 * It stands exactly where the unlabelled grid button stood — the one that
 * was the only way into seven destinations on a phone — so the HUD has
 * gained no control, only a better one. The unread mark is the whole reason
 * the phone is worth a key: something arrives while you are doing something
 * else, and the corner of your eye tells you so.
 */

import { Smartphone } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { cx } from '../../ui/cx.ts';
import { feedback } from '../../ui/index.ts';
import { unreadCount, usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { unreadTotal } from '@roomate/sim';
import { useFlatThread } from './useFlatThread.ts';
import styles from '../hud.module.css';
import own from './phone.module.css';

export function PhoneKey(): React.JSX.Element {
  const show = usePhone((s) => s.show);
  const seen = usePhone((s) => s.read);
  const thread = useFlatThread();
  const chats = usePhoneBook((s) => unreadTotal(s.book));
  const unread =
    unreadCount(
      thread.map((message) => message.id),
      seen,
    ) + chats;

  return (
    <button
      type="button"
      className={cx(styles.iconButton, own.key)}
      aria-label={
        unread > 0 ? `${t('phone.open')}, ${t('phone.unread', { count: unread })}` : t('phone.open')
      }
      onClick={() => {
        feedback('open');
        show();
      }}
      data-testid="phone-key"
    >
      <Smartphone size={18} strokeWidth={2} aria-hidden />
      {unread > 0 ? (
        <span className={own.keyMark} data-testid="phone-key-unread" aria-hidden>
          {unread}
        </span>
      ) : null}
    </button>
  );
}
