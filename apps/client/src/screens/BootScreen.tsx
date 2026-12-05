import { useEffect } from 'react';
import { NightCity, Wordmark } from '../ui/index.ts';
import { useBootProgress } from './useBootProgress.ts';
import styles from './BootScreen.module.css';

export interface BootScreenProps {
  /** Called once everything the boot bar measures has finished. */
  readonly onReady: () => void;
}

/**
 * The first thing a player sees. The page background is already night deep,
 * so there is no white flash before this paints.
 */
export function BootScreen({ onReady }: BootScreenProps): React.JSX.Element {
  const { fraction, ready, label } = useBootProgress();

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(onReady, 260);
    return () => {
      window.clearTimeout(timer);
    };
  }, [ready, onReady]);

  const percent = Math.round(fraction * 100);

  return (
    <div className={styles.boot} data-testid="boot-screen">
      <NightCity />
      <div className={styles.stack}>
        <div className={styles.mark}>
          <Wordmark width={320} />
        </div>
        <div
          className={styles.bar}
          role="progressbar"
          aria-label="Loading"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={styles.fill} style={{ width: `${percent}%` }} />
        </div>
        <span className={styles.label}>{label}</span>
      </div>
    </div>
  );
}
