/**
 * Invite more players into a group, and the way out of it.
 *
 * Lists the players here who are online and not already in the group. An
 * invite is sent to the server, which tells the player; they join or turn
 * it down themselves. "Invited" on the row is only that the invite went,
 * never that they joined — their joining shows when the group updates.
 */

import { useState } from 'react';
import { LogOut, UserPlus } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { contactKind, findThread, type ContactKey } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { feedback, tap } from '../../ui/index.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { usePhone } from '../../state/phone.ts';
import { roomGroupId, usePhoneBook } from '../../state/phoneBook.ts';
import { ContactAvatar, presenceLabel } from './ContactAvatar.tsx';
import type { Contact } from './contacts.ts';
import styles from './messages.module.css';

export interface GroupInviteProps {
  readonly threadId: string;
  readonly contacts: readonly Contact[];
}

export function GroupInvite({ threadId, contacts }: GroupInviteProps): React.JSX.Element | null {
  const net = useNet();
  const thread = usePhoneBook((s) => findThread(s.book, threadId));
  const leaveGroup = usePhoneBook((s) => s.leaveGroup);
  const openChat = usePhone((s) => s.openChat);
  const [sent, setSent] = useState<readonly ContactKey[]>([]);
  const group = roomGroupId(threadId);
  if (thread === undefined || group === null) return null;

  const candidates = contacts.filter(
    (c) =>
      contactKind(c.key) === 'player' && c.presence === 'online' && !thread.members.includes(c.key),
  );

  return (
    <div className={styles.fill} data-testid="phone-group-invite">
      <div className={styles.scroll}>
        {candidates.length === 0 ? <p className={styles.note}>{t('phone.invite.none')}</p> : null}
        <div className={styles.list}>
          {candidates.map((contact) => {
            const done = sent.includes(contact.key);
            return (
              <button
                key={contact.key}
                type="button"
                className={styles.row}
                disabled={done}
                onClick={() => {
                  tap();
                  net.connection.inviteToGroup(group, contact.key.slice('player:'.length));
                  setSent([...sent, contact.key]);
                }}
                data-testid="phone-invite-player"
              >
                <ContactAvatar contact={contact} />
                <span className={styles.text}>
                  <span className={styles.name}>{contact.name}</span>
                  <span className={styles.line}>{presenceLabel(contact)}</span>
                </span>
                <span className={styles.side}>
                  {done ? (
                    t('phone.invite.sent')
                  ) : (
                    <UserPlus size={18} strokeWidth={2} aria-label={t('phone.invite.add')} />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.footer}>
        <button
          type="button"
          className={cx(styles.action, styles.actionQuiet)}
          onClick={() => {
            feedback('cancel');
            leaveGroup(threadId, net.connection);
            openChat({ kind: 'list' });
          }}
          data-testid="phone-group-leave"
        >
          <LogOut size={18} strokeWidth={2} aria-hidden />
          {t('phone.group.leave')}
        </button>
      </div>
    </div>
  );
}
