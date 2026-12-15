/**
 * The "Never smooth." stamp on screen (`stamp.ts` decides when).
 *
 * The motto's last words in the brand's display face, struck at the top
 * edge like a rubber stamp: it lands on the chaos curve with a small
 * bounce, holds, and eases away on the smooth one. It sits beside the
 * comedy chips' column, clear of the choice sheet on the right and of the
 * middle of the screen, takes no touch and makes no sound.
 */

import { MOTTO } from '@roomate/content';
import { cx } from '../ui/index.ts';
import { useMottoStamp } from './stamp.ts';
import styles from './motto.module.css';

export function NeverSmooth(): React.JSX.Element | null {
  const stamp = useMottoStamp((s) => s.stamp);
  if (stamp === null) return null;
  return (
    <div
      key={stamp.id}
      className={cx(styles.stamp, stamp.phase === 'out' && styles.stampOut)}
      aria-hidden="true"
      data-testid="motto-stamp"
    >
      <span className={styles.stampInk}>{MOTTO.stamp}</span>
    </div>
  );
}
