/**
 * Pick someone to message: the flat's cast, the players here now, and
 * anybody you have talked to before. Every dot is real presence — see
 * `contacts.ts` — so the list itself answers "who is about?".
 */

import { t } from '@roomate/content';
import { contactKind } from '@roomate/sim';
import { tap } from '../../ui/index.ts';
import { usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { ContactAvatar, presenceLabel } from './ContactAvatar.tsx';
import type { Contact } from './contacts.ts';
import styles from './messages.module.css';

export interface NewChatProps {
  readonly contacts: readonly Contact[];
}

export function NewChat({ contacts }: NewChatProps): React.JSX.Element {
  const openDirect = usePhoneBook((s) => s.openDirect);
  const openChat = usePhone((s) => s.openChat);

  const cast = contacts.filter((c) => contactKind(c.key) === 'cast' && c.presence !== 'offline');
  const players = contacts.filter(
    (c) => contactKind(c.key) === 'player' && c.presence !== 'offline',
  );
  const earlier = contacts.filter((c) => c.presence === 'offline');

  const row = (contact: Contact): React.JSX.Element => (
    <button
      key={contact.key}
      type="button"
      className={styles.row}
      onClick={() => {
        tap();
        const id = openDirect(contact.key, contact.name);
        openChat({ kind: 'thread', id });
      }}
      data-testid="phone-contact"
      data-contact={contact.key}
    >
      <ContactAvatar contact={contact} />
      <span className={styles.text}>
        <span className={styles.name}>{contact.name}</span>
        <span className={styles.line}>{presenceLabel(contact)}</span>
      </span>
      <span />
    </button>
  );

  if (contacts.length === 0) {
    return (
      <div className={styles.scroll}>
        <p className={styles.note}>{t('phone.contacts.none')}</p>
      </div>
    );
  }

  return (
    <div className={styles.scroll} data-testid="phone-contacts">
      {cast.length > 0 ? (
        <>
          <h3 className={styles.section}>{t('phone.contacts.cast')}</h3>
          <div className={styles.list}>{cast.map(row)}</div>
        </>
      ) : null}
      <h3 className={styles.section}>{t('phone.contacts.players')}</h3>
      {players.length > 0 ? (
        <div className={styles.list}>{players.map(row)}</div>
      ) : (
        <p className={styles.note}>{t('phone.contacts.players.none')}</p>
      )}
      {earlier.length > 0 ? (
        <>
          <h3 className={styles.section}>{t('phone.contacts.earlier')}</h3>
          <div className={styles.list}>{earlier.map(row)}</div>
        </>
      ) : null}
    </div>
  );
}
