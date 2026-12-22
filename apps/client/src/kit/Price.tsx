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
 * The one coin mark: a gold disc with ROOMATE's R on it, flat, in three
 * colours and drawn heavy, so it reads at 16 px on daylight and on ink.
 * Money anywhere in the game is this coin. The crown is the logo's and stays
 * on the logo.
 */
export function Coin({
  className,
}: {
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <svg className={cx(styles.coin, className)} viewBox="0 0 24 24" aria-hidden="true">
      <circle className={styles.rim} cx="12" cy="12" r="11.5" />
      <circle className={styles.face} cx="12" cy="12" r="9.5" />
      <path className={styles.mark} d="M9 17V7h3.6a3 3 0 0 1 0 6H9m3.4 0 2.9 4" />
    </svg>
  );
}

/**
 * The one way coins are written anywhere in the game: the coin, then the
 * number. One invented Coin, never a real currency. Zero reads "Free".
 */
/**
 * The one coin mark: the crown from ROOMATE's own wordmark on a gold disc.
 * The brand's coin (`/brand/coin.svg`) drawn flat for the interface: no
 * gradient, no outline, three colours, so it reads at 16 px on daylight and
 * on ink. Every coin in the game is this one.
 */
export function Coin({
  className,
}: {
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <svg className={cx(styles.coin, className)} viewBox="0 0 24 24" aria-hidden="true">
      <circle className={styles.rim} cx="12" cy="12" r="11.5" />
      <circle className={styles.face} cx="12" cy="12" r="9.5" />
      <g className={styles.mark} transform="translate(5.4 6.3) scale(0.132)">
        <path d="M10,60L4,18C4,12 10,10 14,15L31,34L44,9C47,3 53,3 56,9L69,34L86,15C90,10 96,12 96,18L90,60Z" />
        <path d="M8,62H92A7,7 0 0 1 92,80H8A7,7 0 0 1 8,62Z" />
      </g>
    </svg>
  );
}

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
      <Coin />
      <span className={styles.amount}>
        {tone === 'earned' ? '+' : ''}
        {format(amountMinor)}
      </span>
      {wasMinor === undefined ? null : <s className={styles.was}>{format(wasMinor)}</s>}
    </span>
  );
}
