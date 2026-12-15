/**
 * A contact's face with the presence dot on it: green online, amber when
 * the connection dropped, violet asleep, grey offline. A group shows the
 * group mark and no dot, because a group is never "online".
 */

import { Users, User } from '../../ui/icons/index.ts';
import { t } from '@roomate/content';
import { RaccoonMark } from '../../ui/index.ts';
import type { Contact, Presence } from './contacts.ts';
import styles from './messages.module.css';

const PRESENCE_LABEL: Readonly<Record<Presence, string>> = {
  online: t('phone.presence.online'),
  away: t('phone.presence.away'),
  asleep: t('phone.presence.asleep'),
  offline: t('phone.presence.offline'),
};

export function presenceLabel(contact: Contact): string {
  if (contact.presence === 'online' && contact.doing !== null) return contact.doing;
  return PRESENCE_LABEL[contact.presence];
}

export interface ContactAvatarProps {
  readonly contact: Contact | null;
  readonly group?: boolean;
}

export function ContactAvatar({ contact, group = false }: ContactAvatarProps): React.JSX.Element {
  return (
    <span className={styles.avatar}>
      {group ? (
        <Users size={18} strokeWidth={2} aria-hidden />
      ) : contact?.characterId ? (
        <RaccoonMark characterId={contact.characterId} size={30} title="" />
      ) : (
        <User size={18} strokeWidth={2} aria-hidden />
      )}
      {!group && contact !== null ? (
        <span
          className={styles.dot}
          data-presence={contact.presence}
          data-testid="presence-dot"
          aria-label={PRESENCE_LABEL[contact.presence]}
          role="img"
        />
      ) : null}
    </span>
  );
}
