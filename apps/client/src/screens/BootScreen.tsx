import { useEffect } from 'react';
import { MOTTO, formatPercent, t } from '@roomate/content';
import { NightCity, Wordmark } from '../ui/index.ts';
import { CalmLine } from '../motto/CalmLine.tsx';
import { useBootProgress } from './useBootProgress.ts';
import styles from './BootScreen.module.css';

export interface BootScreenProps {
  /** Called once everything the boot bar measures has finished. */
  readonly onReady: () => void;
}

/**
 * The first thing a player sees, and the one screen besides the wordmark
 * that wears the ROOMATE identity colours (DECISIONS, 14 December 19:00):
 * the night under the flat's own evening light, the mark, the calm half of
 * the motto once, a hairline that fills as the real work finishes, and a
 * calm line turning under it. Loading is the motto's calm; the raccoons get
 * their say once the game is up. The page background
 * is already night deep, so there is no white flash before this paints.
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
          <Wordmark width={300} />
        </div>
        <p className={styles.slogan}>{MOTTO.calm}</p>
        <div
          className={styles.bar}
          role="progressbar"
          aria-label={t('boot.aria.loading')}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={styles.fill} style={{ width: `${percent}%` }} />
        </div>
        <div className={styles.readout}>
          <span className={styles.label}>{label}</span>
          <span className={styles.percent}>{formatPercent(percent)}</span>
        </div>
        <span className={styles.flavour}>
          <CalmLine />
        </span>
      </div>
    </div>
  );
}
