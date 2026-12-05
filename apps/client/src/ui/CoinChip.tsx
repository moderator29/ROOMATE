import { Plus } from 'lucide-react';
import { formatCoins } from '@roomate/content';
import { useCountUp } from './useCountUp.ts';
import styles from './CoinChip.module.css';

export interface CoinChipProps {
  /** The balance in minor units. 100 minor units is one Coin. */
  readonly amountMinor: number;
  /** Shows the gold plus button. Leave it out and the chip is read-only. */
  readonly onAdd?: (() => void) | undefined;
  readonly testId?: string;
}

/**
 * The coin balance from the app board's top bar.
 *
 * One invented Coin, never a real currency: a gold coin mark and a compact
 * number, so the chip reads the same in every country and still fits a
 * 360px phone. The number rolls to its new value and is re-formatted every
 * frame, so 800 to 2,400 visibly runs up and lands on 2.4K.
 */
export function CoinChip({ amountMinor, onAdd, testId }: CoinChipProps): React.JSX.Element {
  const rolling = useCountUp(amountMinor);

  return (
    <div className={styles.chip} data-testid={testId}>
      <CoinMark />
      <span className={styles.amount}>{formatCoins(rolling)}</span>
      {onAdd ? (
        <button type="button" className={styles.add} onClick={onAdd} aria-label="Get more coins">
          <span className={styles.plus}>
            <Plus size={18} strokeWidth={3} />
          </span>
        </button>
      ) : null}
    </div>
  );
}

/**
 * Placeholder for the brand coin mark.
 *
 * A7 is drawing `/brand/coin.svg`; it is not on disk yet, so this is a gold
 * disc at the same 22px footprint. Swapping it is one element.
 */
function CoinMark(): React.JSX.Element {
  return (
    <svg className={styles.coin} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="var(--c-gold-deep)" />
      <circle cx="12" cy="11" r="9" fill="var(--c-gold)" stroke="var(--c-ink)" strokeWidth="1.6" />
      <circle cx="12" cy="11" r="5.4" fill="none" stroke="var(--c-gold-deep)" strokeWidth="1.6" />
    </svg>
  );
}
