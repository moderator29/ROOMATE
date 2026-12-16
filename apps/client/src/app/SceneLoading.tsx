import { MOTTO, t } from '@roomate/content';
import { Wordmark } from '../ui/index.ts';
import { CalmLine } from '../motto/CalmLine.tsx';
import styles from './SceneLoading.module.css';

/**
 * What fills the screen while the 3D bundle arrives (FRONTEND-INVENTORY
 * 1.2). Never a blank frame. It is the loading identity, the same one the
 * boot card wears: the night, the mark and a running hairline, so the trip
 * from the title into the world reads as one hand-over rather than a
 * spinner on black. The hairline does not pretend to measure anything; the
 * bundle gives no progress to measure.
 *
 * Loading is the calm half of the motto (DECISIONS, 15 December): it is
 * said once under the mark, and calm lines turn under the hairline. The
 * status is named once for a screen reader; the turning lines are not read
 * out every few seconds.
 */
export function SceneLoading(): React.JSX.Element {
  return (
    <div
      className={styles.loading}
      data-testid="scene-loading"
      role="status"
      aria-label={t('boot.label.assets')}
    >
      <div className={styles.stack} aria-hidden="true">
        <span className={styles.mark}>
          <Wordmark width={180} compact idle={false} />
        </span>
        <span className={styles.motto}>{MOTTO.calm}</span>
        <span className={styles.track}>
          <span className={styles.run} />
        </span>
        <CalmLine className={styles.line} />
      </div>
    </div>
  );
}
