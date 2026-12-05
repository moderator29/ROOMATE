/**
 * The roommate list, top left on the board: `Roommates (4/4)`, a row each,
 * gold ring, online dot, name, level and a crown on the host.
 *
 * On a phone it is an avatar stack that opens the list as a sheet, which is
 * what VISION section 7 asks for.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when a `PlayerListPanel`
 * lands there with these props, delete this file and change the import.
 */

import { useState } from 'react';
import { Crown } from 'lucide-react';
import { RaccoonMark } from '../ui/RaccoonMark.tsx';
import { Sheet } from './Sheet.tsx';
import { useGameStore, type Roommate } from '../game/store.ts';
import styles from './hud.module.css';

export interface PlayerListPanelProps {
  readonly players?: readonly Roommate[];
}

export function PlayerListPanel({ players }: PlayerListPanelProps): React.JSX.Element {
  const fromStore = useGameStore((s) => s.roommates);
  const list = players ?? fromStore;
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={styles.stack}
        onClick={() => {
          setOpen(true);
        }}
        aria-label={`Roommates, ${list.length} here`}
        data-testid="roommate-stack"
      >
        {list.slice(0, 3).map((player) => (
          <span className={styles.stackFace} key={player.id}>
            <RaccoonMark characterId={player.id} size={18} />
          </span>
        ))}
        <span className={styles.stackCount}>
          {list.length}/{Math.max(4, list.length)}
        </span>
      </button>

      <Sheet
        open={open}
        title={`Roommates (${list.length}/${Math.max(4, list.length)})`}
        line="Everyone currently in Flat 3B."
        onClose={() => {
          setOpen(false);
        }}
        testId="roommate-sheet"
      >
        <div className={styles.roommateList}>
          {list.map((player, index) => (
            <div
              className={styles.roommateRow}
              key={player.id}
              style={{ animationDelay: `${index * 30}ms` }}
            >
              <span className={styles.stackFace}>
                <RaccoonMark characterId={player.id} size={22} />
              </span>
              <span>
                <span className={styles.roommateName}>{player.name}</span>
                <br />
                <span className={styles.roommateLevel}>Lv. {player.level}</span>
              </span>
              <span>
                {player.host ? <Crown size={16} color="var(--c-gold)" aria-label="Host" /> : null}
                {player.online ? <span className={styles.online} aria-label="Online" /> : null}
              </span>
            </div>
          ))}
        </div>
      </Sheet>
    </>
  );
}
