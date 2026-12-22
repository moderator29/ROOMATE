/**
 * What eating this would do to him: his belly now, and how far up it takes
 * him. A bar against his own hunger, because a bare number means nothing.
 */

import { t } from '@roomate/content';
import { wouldFill } from '@roomate/sim';
import { vars } from '../../ui/style.ts';
import styles from './counter.module.css';

export interface BellyBarProps {
  readonly itemId: string;
  /** 0 to 100, and 100 is full. */
  readonly hunger: number;
}

export function BellyBar({ itemId, hunger }: BellyBarProps): React.JSX.Element {
  const from = Math.round(hunger);
  const to = Math.round(hunger + wouldFill(itemId, hunger));
  const words =
    to === from
      ? t('shop.belly.full')
      : t('shop.belly.fills', { from: String(from), to: String(to) });
  return (
    <div className={styles.belly} data-testid="shop-belly">
      <span className={styles.bellyName}>{t('shop.belly')}</span>
      <span
        className={styles.bellyTrack}
        role="img"
        aria-label={`${t('shop.belly')}: ${words}`}
        style={vars({ '--from': String(from / 100), '--to': String(to / 100) })}
      >
        <span className={styles.bellyGain} />
        <span className={styles.bellyNow} />
      </span>
      <span className={styles.bellyWords}>{words}</span>
    </div>
  );
}
