import { formatCoins, formatCoinsFull, t } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import styles from './Price.module.css';

/**
 * plain    what a thing costs, or a balance.
 * earned   coins coming in: gold, with a plus.
 * short    more than the wallet holds: red, so the refusal is read before
 *          the press.
 */
export type PriceTone = 'plain' | 'earned' | 'short';

export interface PriceProps {
  /** In minor units, as the server holds it. 100 is one Coin. */
  readonly amountMinor: number;
  readonly tone?: PriceTone;
  readonly size?: 's' | 'm' | 'l';
  /** The price before a discount, struck through beside the new one. */
  readonly wasMinor?: number | undefined;
  /**
   * Shorten to 12.4K. Only for a balance glanced at in the HUD: a price, a
   * debt and a total are always written in full.
   */
  readonly compact?: boolean;
  readonly testId?: string | undefined;
}

/**
 * The one way coins are written anywhere in the game: the coin, then the
 * number. One invented Coin, never a real currency. Zero reads "Free".
 */
export function Price({
  amountMinor,
  tone = 'plain',
  size = 'm',
  wasMinor,
  compact = false,
  testId,
}: PriceProps): React.JSX.Element {
  const format = compact && tone !== 'short' ? formatCoins : formatCoinsFull;
  if (amountMinor === 0 && tone === 'plain') {
    return (
      <span className={cx(styles.price, styles[size], styles.free)} data-testid={testId}>
        {t('kit.price.free')}
      </span>
    );
  }
  return (
    <span className={cx(styles.price, styles[size], styles[tone])} data-testid={testId}>
      <svg className={styles.coin} viewBox="0 0 24 24" aria-hidden="true">
        <circle className={styles.rim} cx="12" cy="12" r="11" />
        <circle className={styles.face} cx="12" cy="12" r="8.5" />
        <path className={styles.mark} d="M9.5 16V8h3.2a2.4 2.4 0 0 1 0 4.8H9.5m3 0 2.2 3.2" />
      </svg>
      <span className={styles.amount}>
        {tone === 'earned' ? '+' : ''}
        {format(amountMinor)}
      </span>
      {wasMinor === undefined ? null : <s className={styles.was}>{format(wasMinor)}</s>}
    </span>
  );
}
