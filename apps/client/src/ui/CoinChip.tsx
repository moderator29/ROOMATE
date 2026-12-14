import { Coins, ShoppingBag } from './icons/index.ts';
import { formatCoins, SHELL_COPY } from '@roomate/content';
import { feedback } from './feedback.ts';
import { useCountUp } from './useCountUp.ts';
import styles from './CoinChip.module.css';

export interface CoinChipProps {
  /** The balance in minor units. 100 minor units is one Coin. */
  readonly amountMinor: number;
  /** Shows the gold plus button. Leave it out and the chip is read-only. */
  readonly onAdd?: (() => void) | undefined;
  readonly testId?: string;
  /**
   * Which purse this is ("Your coins", "House jar"). Wherever two balances
   * can be on one screen, each says whose it is (Lane 9's R-19).
   */
  readonly label?: string | undefined;
}

/**
 * The coin balance from the app board's top bar.
 *
 * One invented Coin, never a real currency: the coin mark and a compact
 * number, so the chip reads the same in every country and still fits a
 * 360px phone. The number rolls to its new value and is re-formatted every
 * frame, so 800 to 2,400 visibly runs up and lands on 2.4K. The mark is
 * the same Lucide coins the HUD's purse draws, in the earned gold, so two
 * balances on one screen never look like two currencies; the label says
 * whose each one is.
 *
 * The trailing button goes to the shop. It used to be a plus labelled "Get
 * more coins", which promised something the shop cannot do — it only spends
 * them — so it now carries the shop's own mark and the shop's own name.
 * Coins are earned in the flat.
 */
export function CoinChip({ amountMinor, onAdd, testId, label }: CoinChipProps): React.JSX.Element {
  const rolling = useCountUp(amountMinor);

  return (
    <div className={styles.chip} data-testid={testId}>
      <Coins className={styles.coin} size={18} strokeWidth={2.4} aria-hidden />
      {label === undefined ? null : <span className={styles.label}>{label}</span>}
      <span className={styles.amount}>{formatCoins(rolling)}</span>
      {onAdd ? (
        <button
          type="button"
          className={styles.add}
          onClick={() => {
            feedback('tap');
            onAdd();
          }}
          aria-label={SHELL_COPY['coins.shop.open']}
          title={SHELL_COPY['coins.shop.open']}
        >
          <span className={styles.plus}>
            <ShoppingBag size={16} strokeWidth={2.5} />
          </span>
        </button>
      ) : null}
    </div>
  );
}
