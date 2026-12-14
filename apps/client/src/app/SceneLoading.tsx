import { t } from '@roomate/content';
import { Wordmark } from '../ui/index.ts';
import styles from './SceneLoading.module.css';

/**
 * What fills the screen while the 3D bundle arrives (FRONTEND-INVENTORY
 * 1.2). Never a blank frame. It is the loading identity, the same one the
 * boot card wears: the night, the mark and a running hairline, so the trip
 * from the title into the world reads as one hand-over rather than a
 * spinner on black. The hairline does not pretend to measure anything; the
 * bundle gives no progress to measure.
 */
export function SceneLoading(): React.JSX.Element {
  return (
    <div className={styles.loading} data-testid="scene-loading" role="status" aria-live="polite">
      <div className={styles.stack}>
        <span className={styles.mark}>
          <Wordmark width={180} compact idle={false} />
        </span>
        <span className={styles.track} aria-hidden="true">
          <span className={styles.run} />
        </span>
        <span className={styles.line}>{t('boot.label.assets')}</span>
      </div>
    </div>
  );
}
