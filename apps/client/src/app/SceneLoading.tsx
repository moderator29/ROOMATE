import { t } from '@roomate/content';
import { Spinner } from '../ui/index.ts';
import styles from './SceneLoading.module.css';

/** What fills the screen while the 3D bundle arrives. Never a blank frame. */
export function SceneLoading(): React.JSX.Element {
  return (
    <div className={styles.loading} data-testid="scene-loading">
      <div className={styles.stack}>
        <Spinner size={36} />
        <span className={styles.line}>{t('boot.label.assets')}</span>
      </div>
    </div>
  );
}
