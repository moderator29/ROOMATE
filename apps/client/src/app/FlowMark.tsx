import { t } from '@roomate/content';
import { Wordmark } from '../ui/Wordmark.tsx';
import styles from './FlowMark.module.css';

/**
 * The loading identity: the wordmark over a thin running line, on the veil
 * every flow hand-over passes through (IDENTITY.md §5). The loading card and
 * the game-reveal veil both draw exactly this, so a scene that finishes
 * loading under the veil changes nothing the player can see until the veil
 * itself lifts.
 */
export function FlowMark(): React.JSX.Element {
  return (
    <div className={styles.mark}>
      <Wordmark width={176} compact idle={false} />
      <span className={styles.track}>
        <span className={styles.run} />
      </span>
      <span className={styles.label}>{t('boot.label.assets')}</span>
    </div>
  );
}
