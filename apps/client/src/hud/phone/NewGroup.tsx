/**
 * Start a group: with the flat's roommates, or with players who are here.
 *
 * Not both in one group, and the screen says why: the roommates answer on
 * this device alone, so the players in the group would read half a
 * conversation. A roommate group lives on the phone; a player group is
 * held by the server, which sends each invited player an invitation to
 * join or turn down. The group opens once the server says it exists.
 */

import { useEffect, useState } from 'react';
import { Check } from '../../ui/icons/index.ts';
import { PHONE_CHAT, t } from '@roomate/content';
import { contactKind, type ContactKey, type GroupRefusal } from '@roomate/sim';
import { cx } from '../../ui/cx.ts';
import { feedback, tap } from '../../ui/index.ts';
import { useNet } from '../../net/NetProvider.tsx';
import { usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { ContactAvatar, presenceLabel } from './ContactAvatar.tsx';
import type { Contact } from './contacts.ts';
import styles from './messages.module.css';

type Refusal = GroupRefusal | 'mixed' | 'failed';

const REFUSAL: Readonly<Record<Refusal, string>> = {
  name: t('phone.group.refused.name'),
  'too-few': t('phone.group.refused.few'),
  'too-many': t('phone.group.refused.many'),
  mixed: t('phone.group.mixed'),
  failed: t('phone.group.failed'),
};

/** How long to wait for the server to say the group exists. */
const START_WAIT_MS = 6_000;

export interface NewGroupProps {
  readonly contacts: readonly Contact[];
}

export function NewGroup({ contacts }: NewGroupProps): React.JSX.Element {
  const net = useNet();
  const createGroup = usePhoneBook((s) => s.createGroup);
  const startPlayerGroup = usePhoneBook((s) => s.startPlayerGroup);
  const created = usePhoneBook((s) => s.created);
  const openChat = usePhone((s) => s.openChat);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<readonly ContactKey[]>([]);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [waiting, setWaiting] = useState<string | null>(null);

  /* The server answered with the group this phone asked for: open it. */
  useEffect(() => {
    if (waiting === null || created?.ref !== waiting) return;
    feedback('confirm');
    openChat({ kind: 'thread', id: created.threadId });
  }, [waiting, created, openChat]);

  useEffect(() => {
    if (waiting === null) return undefined;
    const timer = window.setTimeout(() => {
      setWaiting(null);
      setRefusal('failed');
    }, START_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [waiting]);

  const cast = contacts.filter((c) => contactKind(c.key) === 'cast' && c.presence !== 'offline');
  const players = contacts.filter(
    (c) => contactKind(c.key) === 'player' && c.presence === 'online',
  );
  const pickedPlayers = picked.filter((key) => contactKind(key) === 'player');
  const mixed = pickedPlayers.length > 0 && pickedPlayers.length < picked.length;
  const enough =
    pickedPlayers.length > 0 ? picked.length >= 1 : picked.length + 1 >= PHONE_CHAT.groupMin;
  const ready = name.trim().length > 0 && enough && !mixed && waiting === null;

  const make = (): void => {
    if (pickedPlayers.length > 0) {
      const ref = startPlayerGroup(name, picked, net.connection);
      if (ref === null) {
        setRefusal('failed');
        return;
      }
      tap();
      setWaiting(ref);
      return;
    }
    const made = createGroup(name, picked);
    if (!made.ok) {
      setRefusal(made.reason);
      return;
    }
    feedback('confirm');
    openChat({ kind: 'thread', id: made.id });
  };

  const row = (contact: Contact): React.JSX.Element => {
    const on = picked.includes(contact.key);
    return (
      <button
        key={contact.key}
        type="button"
        className={styles.row}
        aria-pressed={on}
        onClick={() => {
          tap();
          setRefusal(null);
          setPicked(on ? picked.filter((key) => key !== contact.key) : [...picked, contact.key]);
        }}
        data-testid="phone-group-pick"
        data-contact={contact.key}
      >
        <ContactAvatar contact={contact} />
        <span className={styles.text}>
          <span className={styles.name}>{contact.name}</span>
          <span className={styles.line}>{presenceLabel(contact)}</span>
        </span>
        <span className={styles.tick}>
          <Check size={16} strokeWidth={2} aria-hidden />
        </span>
      </button>
    );
  };

  const shown: Refusal | null = mixed ? 'mixed' : refusal;

  return (
    <div className={styles.fill} data-testid="phone-group">
      <div className={styles.scroll}>
        <label className={styles.groupField}>
          <span className={styles.label}>{t('phone.group.name')}</span>
          <input
            className={styles.field}
            value={name}
            maxLength={PHONE_CHAT.groupNameMax}
            onChange={(event) => {
              setName(event.target.value);
              setRefusal(null);
            }}
            data-testid="phone-group-name"
          />
        </label>
        <h3 className={styles.section}>{t('phone.group.pick')}</h3>
        {cast.length > 0 ? (
          <>
            <h4 className={styles.section}>{t('phone.contacts.cast')}</h4>
            <div className={styles.list}>{cast.map(row)}</div>
          </>
        ) : null}
        <h4 className={styles.section}>{t('phone.group.players')}</h4>
        {players.length > 0 ? (
          <div className={styles.list}>{players.map(row)}</div>
        ) : (
          <p className={styles.note}>{t('phone.contacts.players.none')}</p>
        )}
        {shown === null ? null : (
          <p className={styles.refusal} role="alert">
            {REFUSAL[shown]}
          </p>
        )}
      </div>
      <div className={styles.footer}>
        <button
          type="button"
          className={cx(styles.action, styles.actionPrimary)}
          disabled={!ready}
          onClick={make}
          data-testid="phone-group-make"
        >
          {waiting === null ? t('phone.group.make') : t('phone.group.starting')}
        </button>
      </div>
    </div>
  );
}
