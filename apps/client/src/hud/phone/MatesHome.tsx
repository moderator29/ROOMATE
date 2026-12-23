/**
 * Mates opens on the people: each face, how he feels about you, what he is
 * up to and where, and the last thing he said. Tap him to talk; the key on
 * his row walks you over. Everybody else, and tonight, stand under them.
 */

import { Footprints, UserPlus, Users } from '../../ui/icons/index.ts';
import { isPrivateFlat, mp, t, type CharacterId } from '@roomate/content';
import { contactKind } from '@roomate/sim';
import { RaccoonMark, ReactionMark, tap, useIsUpright, vars } from '../../ui/index.ts';
import { IconButton, List, Row } from '../../kit/index.ts';
import { useGameStore } from '../../game/store.ts';
import { usePlayNet } from '../../net/play/playStore.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { usePhone } from '../../state/phone.ts';
import { usePhoneBook } from '../../state/phoneBook.ts';
import { MARK_COPY } from '../markCopy.ts';
import { ContactAvatar, presenceLabel } from './ContactAvatar.tsx';
import type { Contact } from './contacts.ts';
import { moodFace } from './moodFace.ts';
import { ownReason, useLastSaid } from './lastSaid.ts';
import { Tonight } from './Tonight.tsx';
import styles from './mates.module.css';

export interface MatesHomeProps {
  readonly contacts: readonly Contact[];
  /** Everyone in the building and beyond: friends and their codes. */
  readonly onFriends: () => void;
  /** Opens the flat to others, and puts the phone away so he sees them arrive. */
  readonly onTogether: () => void;
  /** Walks him over to a roommate. Not given where there is nobody to walk to. */
  readonly onWalkTo?: ((id: CharacterId) => void) | undefined;
}

export function MatesHome({
  contacts,
  onFriends,
  onTogether,
  onWalkTo,
}: MatesHomeProps): React.JSX.Element {
  const household = useGameStore((s) => s.roommates);
  const agents = useGameStore((s) => s.agents);
  /* The household lists the player too, who is not a mate of his own. */
  const roommates = household.filter((mate) => agents.some((agent) => agent.id === mate.id));
  const said = useLastSaid();
  const openDirect = usePhoneBook((s) => s.openDirect);
  const openChat = usePhone((s) => s.openChat);
  /* A wider window has the HUD's own chip for this (`PlayNetBar`). */
  const upright = useIsUpright();
  const inFlat = usePlace((s) => isPrivateFlat(s.place));
  const alone = usePlayNet((s) => !s.hosting && s.flatCode === null);
  const canInvite = upright && inFlat && alone;
  const players = contacts.filter(
    (contact) => contactKind(contact.key) === 'player' && contact.presence !== 'offline',
  );

  const talk = (key: Contact['key'], name: string) => (): void => {
    tap();
    openChat({ kind: 'thread', id: openDirect(key, name) });
  };

  return (
    <div className={styles.page} data-testid="phone-mates">
      {roommates.length === 0 && players.length === 0 ? (
        <p className={styles.nobody}>{t('hud.roommates.alone')}</p>
      ) : null}
      <ul className={styles.list}>
        {roommates.map((mate, index) => {
          const goal = agents.find((agent) => agent.id === mate.id)?.goal ?? null;
          const line = said[mate.id] ?? ownReason(mate.id, goal);
          return (
            <li key={mate.id} className={styles.mate} style={vars({ '--i': String(index) })}>
              <button
                type="button"
                className={styles.talk}
                onClick={talk(`cast:${mate.id}`, mate.name)}
                data-testid={`phone-mate-${mate.id}`}
              >
                <span className={styles.face}>
                  <RaccoonMark
                    characterId={mate.id}
                    size={72}
                    mood={moodFace(mate, goal)}
                    title=""
                  />
                  <span className={styles.mood}>
                    <ReactionMark
                      mark={mate.mark}
                      size="s"
                      plain
                      label={t(MARK_COPY[mate.mark], { name: mate.name })}
                    />
                  </span>
                </span>
                <span className={styles.text}>
                  <span className={styles.name}>{mate.name}</span>
                  <span className={styles.doing}>{mate.doing}</span>
                  {line === null ? null : <q className={styles.said}>{line}</q>}
                </span>
              </button>
              {onWalkTo === undefined ? null : (
                <IconButton
                  icon={Footprints}
                  label={t('phone.mates.walk', { name: mate.name })}
                  variant="quiet"
                  onClick={() => {
                    onWalkTo(mate.id);
                  }}
                  testId={`phone-mate-walk-${mate.id}`}
                />
              )}
            </li>
          );
        })}
        {players.map((player, index) => (
          <li
            key={player.key}
            className={styles.mate}
            style={vars({ '--i': String(roommates.length + index) })}
          >
            <button
              type="button"
              className={styles.talk}
              onClick={talk(player.key, player.name)}
              data-testid="phone-mate-player"
            >
              <span className={styles.face}>
                <ContactAvatar contact={player} />
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{player.name}</span>
                <span className={styles.doing}>{presenceLabel(player)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Tonight />
      <List>
        {canInvite ? (
          <Row
            icon={UserPlus}
            title={mp('net.open')}
            onClick={onTogether}
            testId="phone-mates-together"
          />
        ) : null}
        <Row
          icon={Users}
          title={t('phone.mates.friends')}
          onClick={onFriends}
          testId="phone-app-people"
        />
      </List>
    </div>
  );
}
