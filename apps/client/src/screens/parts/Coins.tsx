/**
 * An amount of money, drawn the one way.
 *
 * The gold mark and a number, never a currency symbol: ROOMATE's Coin is
 * invented so the game reads the same in every country. Every figure on a
 * money screen goes through here, so the mark, the size and the formatting
 * can only ever agree with each other.
 */

import { formatCoins, formatCoinsFull } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import styles from './coins.module.css';

export type CoinsSize = 'hero' | 'row' | 'small';

export interface CoinsProps {
  readonly amountMinor: number;
  readonly size?: CoinsSize;
  /** The exact figure, grouped, instead of the compact 2.4K form. */
  readonly exact?: boolean;
  /** A minus for money going out, a plus for money coming in. */
  readonly sign?: 'out' | 'in';
  readonly testId?: string;
}

const MARK: Readonly<Record<CoinsSize, number>> = { hero: 34, row: 18, small: 15 };

export function Coins({
  amountMinor,
  size = 'row',
  exact = false,
  sign,
  testId,
}: CoinsProps): React.JSX.Element {
  const mark = MARK[size];
  return (
    <span
      className={cx(styles.coins, styles[size], sign === 'in' && styles.in)}
      data-testid={testId}
    >
      <img className={styles.mark} src="/brand/coin.svg" alt="" width={mark} height={mark} />
      <span className={styles.value}>
        {/* The sign belongs to the number: "+1,130", never a plus before the coin. */}
        {sign === undefined ? null : (
          <span className={styles.sign}>{sign === 'in' ? '+' : '\u2212'}</span>
        )}
        {exact ? formatCoinsFull(amountMinor) : formatCoins(amountMinor)}
      </span>
    </span>
  );
}
