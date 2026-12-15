/**
 * The wallet, on the phone.
 *
 * It shows what the household has and when rent lands, and it hands over to
 * the Jar for the rest. It does not duplicate the Jar: the directive's rule
 * about the phone is that it is where money *lives*, and the Jar is the
 * screen that was built for the detail. Two screens showing the same ledger
 * in two layouts is how a product gets twice as big and no better.
 *
 * Every figure comes from the simulation's own household state. Nothing
 * here computes a price, and nothing here decides a balance.
 */

import { ArrowUpRight, PiggyBank } from '../../ui/icons/index.ts';
import { formatCoins, t } from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import styles from './phone.module.css';

export interface WalletProps {
  readonly onOpenJar: () => void;
}

export function Wallet({ onOpenJar }: WalletProps): React.JSX.Element {
  const balance = useGameStore((s) => s.household.balance);
  const days = useGameStore((s) => s.daysUntilRent);

  const rent =
    days <= 0
      ? t('phone.wallet.rent.today')
      : days === 1
        ? t('phone.wallet.rent.one')
        : t('phone.wallet.rent', { days });

  return (
    <div className={styles.wallet} data-testid="phone-wallet">
      <p className={styles.balanceLabel}>{t('phone.wallet.balance')}</p>
      <p className={styles.balance} data-testid="phone-balance">
        <PiggyBank size={18} strokeWidth={2} aria-hidden />
        {formatCoins(balance)}
      </p>
      <p className={styles.rent} data-rent={days <= 1 ? 'soon' : undefined}>
        {rent}
      </p>
      <button
        type="button"
        className={styles.walletRow}
        onClick={onOpenJar}
        data-testid="phone-open-jar"
      >
        <span>
          <span className={styles.rowTitle}>{t('phone.wallet.open')}</span>
          <span className={styles.rowLine}>{t('phone.wallet.ledger')}</span>
        </span>
        <ArrowUpRight size={18} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}
