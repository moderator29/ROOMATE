import { useEffect, useState } from 'react';
import { formatPercent, t, type CopyId } from '@roomate/content';
import { NightCity, Wordmark } from '../ui/index.ts';
import { useBootProgress } from './useBootProgress.ts';
import styles from './BootScreen.module.css';

/** Rotated under the bar so a slow connection never shows one line twice. */
const BOOT_LINES: readonly CopyId[] = [
  'boot.line.1',
  'boot.line.2',
  'boot.line.3',
  'boot.line.4',
  'boot.line.5',
  'boot.line.6',
  'boot.line.7',
  'boot.line.8',
];

const LINE_MS = 1400;

export interface BootScreenProps {
  /** Called once everything the boot bar measures has finished. */
  readonly onReady: () => void;
}

/**
 * The first thing a player sees, and the one screen besides the wordmark
 * that wears the ROOMATE identity colours (DECISIONS, 14 December 19:00):
 * the night under the flat's own evening light, the mark, the slogan once,
 * and a hairline that fills as the real work finishes. The page background
 * is already night deep, so there is no white flash before this paints.
 */
export function BootScreen({ onReady }: BootScreenProps): React.JSX.Element {
  const { fraction, ready, label } = useBootProgress();
  const [line, setLine] = useState(() => Math.floor(Math.random() * BOOT_LINES.length));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLine((current) => (current + 1) % BOOT_LINES.length);
    }, LINE_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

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
        <p className={styles.slogan}>{t('home.slogan')}</p>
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
        <span key={line} className={styles.flavour}>
          {t(BOOT_LINES[line] ?? 'boot.line.1')}
        </span>
      </div>
    </div>
  );
}
