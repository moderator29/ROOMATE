/**
 * How fast the car is going, as a number.
 *
 * Small and self-contained: it sits on the drive's own cluster and asks
 * nothing of the HUD. The drive writes its speed once a frame into the same
 * plain record the walk-through reads; this looks at it a few times a
 * second, because a figure that changes sixty times a second cannot be
 * read and a render a frame costs more than the number is worth.
 */

import { useEffect, useState } from 'react';
import { DRIVE_FEEL, tt } from '@roomate/content';
import { readoutKph } from '@roomate/sim';
import { perfStats } from '../../perf/stats.ts';
import styles from './drive.module.css';

export function SpeedReadout(): React.JSX.Element {
  const [kph, setKph] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setKph(readoutKph(perfStats.driveSpeedMps));
    }, 1000 / DRIVE_FEEL.readoutHz);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  return (
    <p className={styles.speed} data-testid="drive-speed" aria-label={tt('drive.speed.label')}>
      <span className={styles.speedValue}>{kph}</span>
      <span className={styles.speedUnit}>{tt('drive.speed.unit')}</span>
    </p>
  );
}
