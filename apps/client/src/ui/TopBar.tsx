import type { ReactNode } from 'react';
import type { CharacterId } from '@roomate/content';
import { Avatar } from './Avatar.tsx';
import { CoinChip } from './CoinChip.tsx';
import { Meter } from './Meter.tsx';
import styles from './TopBar.module.css';

export interface TopBarProps {
  readonly name: string;
  readonly characterId: CharacterId;
  readonly level: number;
  /** Progress through the current level, 0 to 1. */
  readonly xpFraction: number;
  /**
   * The same progress in words ("40 / 120 XP"), so an empty bar at the
   * start of a level reads as a number, not as a broken line.
   */
  readonly xpLabel?: string | undefined;
  /** Balance in minor units. 100 minor units is one Coin. */
  readonly coinsMinor: number;
  readonly onAvatar?: (() => void) | undefined;
  readonly onAddCoins?: (() => void) | undefined;
  /** Extra controls on the right, such as a settings gear. */
  readonly extra?: ReactNode;
}

/** The app board's top bar: who you are, how far along, what you own. */
export function TopBar({
  name,
  characterId,
  level,
  xpFraction,
  xpLabel,
  coinsMinor,
  onAvatar,
  onAddCoins,
  extra,
}: TopBarProps): React.JSX.Element {
  return (
    <header className={styles.bar} data-testid="top-bar">
      <div className={styles.identity}>
        <Avatar characterId={characterId} size={40} onClick={onAvatar} label={`${name}, profile`} />
        <div className={styles.text}>
          <span className={styles.name}>{name}</span>
          <span className={styles.levelRow}>
            <span className={styles.level}>Lv. {level}</span>
            <span className={styles.xp}>
              <Meter label="Experience" value={xpFraction} slim tone="gold" />
            </span>
            {xpLabel === undefined ? null : <span className={styles.xpLabel}>{xpLabel}</span>}
          </span>
        </div>
      </div>
      <div className={styles.right}>
        <CoinChip amountMinor={coinsMinor} onAdd={onAddCoins} testId="coin-chip" />
        {extra}
      </div>
    </header>
  );
}
