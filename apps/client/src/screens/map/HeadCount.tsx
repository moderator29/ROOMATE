/**
 * How many raccoons are in a place, as one mark.
 *
 * The one idea worth taking from the live maps in `docs/refs/city`: a pin
 * that carries a head-count tells you the world is inhabited, and it costs a
 * number. Ours is drawn in our own kit — a Lucide mark and a figure on a
 * gold chip — and it is only ever rendered when the number is real and
 * greater than nobody. A count of zero is not drawn, because an empty place
 * is told by the silence, not by a nought.
 */

import { Users } from '../../ui/icons/index.ts';
import { formatNumber, t } from '@roomate/content';
import styles from './map.module.css';

export interface HeadCountProps {
  readonly count: number;
  readonly testId?: string;
}

export function HeadCount({ count, testId }: HeadCountProps): React.JSX.Element | null {
  if (count <= 0) return null;
  return (
    <span
      className={styles.heads}
      data-testid={testId}
      role="status"
      aria-label={t('map.count.label', { count: formatNumber(count) })}
    >
      <Users size={15} strokeWidth={2.6} aria-hidden="true" />
      {formatNumber(count)}
    </span>
  );
}
