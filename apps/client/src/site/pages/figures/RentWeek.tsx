/** The week the game is built round: seven days, one bill. */

import { CHORES, ECONOMY, formatCoinsFull } from '@roomate/content';
import { cx } from '../../../ui/cx.ts';
import { HELP } from '../../copy/help.ts';
import styles from './figures.module.css';

const DAYS = Array.from({ length: ECONOMY.rentEveryDays }, (_, i) => i + 1);

export function RentWeek(): React.JSX.Element {
  const short = ECONOMY.rentAmount - ECONOMY.startBalance;
  return (
    <figure className={styles.figure}>
      <ol className={styles.week}>
        {DAYS.map((day) => (
          <li key={day} className={cx(day === ECONOMY.rentEveryDays && styles.rentDay)}>
            <span>{HELP.rent.day}</span>
            <strong>{day}</strong>
          </li>
        ))}
      </ol>
      <dl className={styles.sums}>
        <div>
          <dt>{HELP.rent.jar}</dt>
          <dd>{formatCoinsFull(ECONOMY.startBalance)}</dd>
        </div>
        <div>
          <dt>{HELP.rent.find}</dt>
          <dd>{formatCoinsFull(short)}</dd>
        </div>
        <div>
          <dt>{HELP.rent.due}</dt>
          <dd>{formatCoinsFull(ECONOMY.rentAmount)}</dd>
        </div>
        <div>
          <dt>{HELP.rent.late}</dt>
          <dd>{formatCoinsFull(ECONOMY.lateFee)}</dd>
        </div>
      </dl>
      <figcaption>
        {HELP.rent.caption(
          formatCoinsFull(Math.min(...CHORES.map((chore) => chore.reward))),
          formatCoinsFull(Math.max(...CHORES.map((chore) => chore.reward))),
        )}
      </figcaption>
    </figure>
  );
}
