/**
 * Who is in the flat, top left on the board.
 *
 * The panel is the shared one in `apps/client/src/ui`: a full list with room,
 * an avatar stack without. On a phone the stack opens the same list as a
 * sheet, which is what VISION section 7 asks for.
 */

import { FLAT_3B, formatNumber, t } from '@roomate/content';
import { useState } from 'react';
import { PlayerListPanel, Sheet, type PlayerEntry } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

/** How many Flat 3B sleeps. The flat owns the figure, not this panel. */
const CAPACITY = FLAT_3B.sleeps;

export function RoommatePanel(): React.JSX.Element {
  const roommates = useGameStore((s) => s.roommates);
  const [open, setOpen] = useState(false);

  const players: readonly PlayerEntry[] = roommates.map((mate) => ({
    id: mate.id,
    name: mate.name,
    characterId: mate.id,
    level: mate.level,
    online: mate.online,
    host: mate.host,
  }));

  return (
    <>
      <PlayerListPanel
        players={players}
        capacity={CAPACITY}
        compact
        onOpen={() => {
          setOpen(true);
        }}
        testId="roommate-stack"
      />

      <Sheet
        open={open}
        title={t('hud.roommates.title', {
          here: formatNumber(players.length),
          capacity: formatNumber(CAPACITY),
        })}
        onClose={() => {
          setOpen(false);
        }}
        testId="roommate-sheet"
      >
        <PlayerListPanel players={players} capacity={CAPACITY} testId="roommate-list" />

        {roommates.length === 0 ? (
          <p className={styles.doingNone} data-testid="roommate-doing-empty">
            {t('hud.roommates.alone')}
          </p>
        ) : null}

        <ul className={styles.doingList} data-testid="roommate-doing">
          {roommates.map((mate) => (
            <li key={mate.id}>
              <strong>{mate.name}</strong>
              <span>{mate.doing}</span>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
