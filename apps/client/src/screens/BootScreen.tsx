import { useEffect } from 'react';
import { t } from '@roomate/content';
import { Threshold } from '../threshold/Threshold.tsx';
import { useBootProgress } from './useBootProgress.ts';
import styles from './BootScreen.module.css';

export interface BootScreenProps {
  /** Called once everything the boot bar measures has finished. */
  readonly onReady: () => void;
}

/**
 * The first thing a player sees: the front door of Flat 3B, with the light
 * under it filling as the real work finishes. What that work is, is said to a
 * screen reader only. The picture's own ground is painted before the picture lands, so there
 * is no white flash and no blank.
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

  return (
    <div
      className={styles.boot}
      data-testid="boot-screen"
      role="progressbar"
      aria-label={t('boot.aria.loading')}
      aria-valuenow={Math.round(fraction * 100)}
      aria-valuetext={label}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <Threshold door="home" named fraction={fraction} />
    </div>
  );
}
