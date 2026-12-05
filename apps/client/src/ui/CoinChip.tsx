import { Coins, Plus } from 'lucide-react';
import styles from './CoinChip.module.css';

export interface CoinChipProps {
  readonly amount: number;
  /** Shows the gold plus button. Leave out and the chip is read-only. */
  readonly onAdd?: (() => void) | undefined;
  readonly testId?: string;
}

const FORMAT = new Intl.NumberFormat('en', { useGrouping: true });

/** The coin balance from the app board's top bar. */
export function CoinChip({ amount, onAdd, testId }: CoinChipProps): React.JSX.Element {
  return (
    <div className={styles.chip} data-testid={testId}>
      <span className={styles.coin} aria-hidden="true">
        <Coins size={15} strokeWidth={2.6} />
      </span>
      <span className={styles.amount} aria-label={`${FORMAT.format(amount)} coins`}>
        {FORMAT.format(amount)}
      </span>
      {onAdd ? (
        <button type="button" className={styles.add} onClick={onAdd} aria-label="Get more coins">
          <Plus size={18} strokeWidth={3} />
        </button>
      ) : null}
    </div>
  );
}
