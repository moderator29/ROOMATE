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
import { IconButton } from '../../kit/index.ts';
import { unreadCount, usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { unreadTotal } from '@roomate/sim';
import { useFlatThread } from './useFlatThread.ts';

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
    <IconButton
      icon={Smartphone}
      size="s"
      label={t('phone.open')}
      count={unread}
      onClick={show}
      feedback="open"
      testId="phone-key"
    />
  );
}
