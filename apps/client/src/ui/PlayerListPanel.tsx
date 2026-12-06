import { Crown } from 'lucide-react';
import type { CharacterId } from '@roomate/content';
import { Avatar } from './Avatar.tsx';
import { cx } from './cx.ts';
import { vars } from './style.ts';
import { useIsWide } from './useMediaQuery.ts';
import styles from './PlayerListPanel.module.css';

export interface PlayerEntry {
  readonly id: string;
  readonly name: string;
  readonly characterId: CharacterId;
  readonly level: number;
  readonly online: boolean;
  readonly host: boolean;
}

export interface PlayerListPanelProps {
  readonly players: readonly PlayerEntry[];
  /** How many the flat holds, for the "(4/4)" in the title. */
  readonly capacity: number;
  /** Tapping the phone-sized avatar stack. Usually opens a sheet. */
  readonly onOpen?: (() => void) | undefined;
  /** Force the compact stack, whatever the viewport. */
  readonly compact?: boolean;
  readonly testId?: string;
}

/** Who is in the flat. A full panel with room, an avatar stack without. */
export function PlayerListPanel({
  players,
  capacity,
  onOpen,
  compact = false,
  testId,
}: PlayerListPanelProps): React.JSX.Element {
  const wide = useIsWide();
  const title = `Roomates (${players.length}/${capacity})`;

  if (compact || !wide) {
    return (
      <button
        type="button"
        className={styles.stack}
        onClick={onOpen}
        aria-label={title}
        data-testid={testId}
      >
        <span className={styles.faces} aria-hidden="true">
          {players.slice(0, 4).map((player) => (
            <Avatar key={player.id} characterId={player.characterId} size={34} />
          ))}
        </span>
        <span className={styles.count}>
          {players.length}/{capacity}
        </span>
      </button>
    );
  }

  return (
    <section className={styles.panel} data-testid={testId}>
      <h2 className={styles.title}>{title}</h2>
      {players.length === 0 ? (
        <p className={styles.nobody} data-testid="player-list-empty">
          Nobody has moved in yet. The flat is all yours for now.
        </p>
      ) : null}
      <ul className={styles.list}>
        {players.map((player, index) => (
          <li key={player.id} className={styles.row} style={vars({ '--i': String(index) })}>
            <Avatar characterId={player.characterId} size={38} />
            <span className={styles.who}>
              <span className={cx(styles.dot, !player.online && styles.away)} aria-hidden="true" />
              <span className={styles.name}>{player.name}</span>
            </span>
            {player.host ? (
              <span className={styles.crown} aria-label="Host">
                <Crown size={16} strokeWidth={2.6} />
              </span>
            ) : (
              <span />
            )}
            <span className={styles.level}>Lv. {player.level}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
