/**
 * The motto under the wordmark on the title, in two beats.
 *
 * "Slow is smooth. Smooth is fast." eases in, calm and long, on the smooth
 * curve. A beat later "But living with these raccoons is never smooth!"
 * lands on the chaos curve, past its mark and back, with a tiny wobble: the
 * raccoons answering the calm. Reduced motion shows both at once, still.
 */

import { MOTTO, MOTTO_TIMING } from '@roomate/content';
import { vars } from '../ui/index.ts';
import styles from './motto.module.css';

export function MottoLine(): React.JSX.Element {
  return (
    <p
      className={styles.line}
      style={vars({ '--motto-beat': `${String(MOTTO_TIMING.titleChaosBeatMs)}ms` })}
      data-testid="motto-line"
    >
      <span className={styles.calm}>{MOTTO.calm}</span>
      <span className={styles.chaos}>{MOTTO.chaos}</span>
    </p>
  );
}
