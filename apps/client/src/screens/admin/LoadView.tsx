/**
 * The loading and failed states every staff panel shares, so no tab draws
 * its own spinner or its own error.
 */

import { t } from '@roomate/content';
import { FailureState, Skeleton } from '../../ui/index.ts';
import type { Load } from './useLoad.ts';
import styles from './admin.module.css';

interface LoadViewProps<T> {
  readonly load: Load<T>;
  readonly reload: () => void;
  readonly children: (value: T) => React.JSX.Element;
  readonly lines?: number;
}

export function LoadView<T>({
  load,
  reload,
  children,
  lines = 3,
}: LoadViewProps<T>): React.JSX.Element {
  if (load.status === 'loading') {
    return (
      <div className={styles.loading} aria-busy="true" aria-label={t('admin.loading')}>
        <Skeleton lines={lines} />
      </div>
    );
  }
  if (load.status === 'failed') {
    return (
      <FailureState
        title={t('admin.load.error')}
        line={load.refusal.message}
        onRetry={load.refusal.retryable ? reload : undefined}
        retryLabel={t('help.retry')}
        testId="admin-failed"
      />
    );
  }
  return children(load.value);
}
