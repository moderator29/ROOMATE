/**
 * The motto as a sign-off: the last thing on the end-of-day card and the
 * clip sheet, and the quiet foot of the pause sheet and Settings.
 *
 * Always its two halves on two lines (the whole runs past twelve words),
 * the calm one soft, the raccoons' answer in the brand's face. `foot` is the
 * small, quiet version for the bottom of a sheet. No motion of its own: a
 * sign-off arrives with the card it signs.
 */

import { MOTTO } from '@roomate/content';
import { cx } from '../ui/index.ts';
import styles from './motto.module.css';

export interface MottoSignOffProps {
  /** `card` signs a card off; `foot` is the small type at the foot of a sheet. */
  readonly size?: 'card' | 'foot';
}

export function MottoSignOff({ size = 'card' }: MottoSignOffProps): React.JSX.Element {
  return (
    <p className={cx(styles.signOff, size === 'foot' && styles.foot)} data-testid="motto-sign-off">
      <span className={styles.signCalm}>{MOTTO.calm}</span>
      <span className={styles.signChaos}>{MOTTO.chaos}</span>
    </p>
  );
}
