/**
 * The Mend's open bill, as a row among what he owes.
 *
 * It is paid at the hospital's own desk and nowhere else, so the row has no
 * keys: who, how much, and where to go. The amount is the stay's own bill
 * (`openBill`), handed in.
 */

import { MEND_COPY } from '@roomate/content';
import { Coins } from './Coins.tsx';
import styles from './requestRow.module.css';

export function MendBillRow({
  name,
  amountMinor,
}: {
  readonly name: string;
  readonly amountMinor: number;
}): React.JSX.Element {
  return (
    <li className={styles.row} data-testid="jar-mend-bill">
      <div className={styles.head}>
        <span className={styles.who}>{name}</span>
        <span className={styles.amount}>
          <Coins exact amountMinor={amountMinor} />
        </span>
        <p className={styles.note}>{MEND_COPY.payAtDesk}</p>
      </div>
    </li>
  );
}
