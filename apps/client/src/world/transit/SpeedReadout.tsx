/**
 * How fast the car is going, as a number.
 *
 * Written by the drive itself, in the frame that moved the car
 * (`onDrive`), straight into the element: a figure that is never late, and
 * no render for it. It used to look at the speed six times a second and
 * said 4 while the car did 11.
 */

import { useEffect, useRef } from 'react';
import { tt } from '@roomate/content';
import { readoutKph } from '@roomate/sim';
import { driveNow, onDrive } from './driveNav.ts';
import styles from './drive.module.css';

/** Keeps `node` saying the speed. Returns what stops it. */
export function showSpeed(node: { textContent: string | null }): () => void {
  let shown = -1;
  const write = (): void => {
    const kph = readoutKph(driveNow().speedMps);
    if (kph === shown) return;
    shown = kph;
    node.textContent = String(kph);
  };
  write();
  return onDrive(write);
}

export function SpeedReadout(): React.JSX.Element {
  const value = useRef<HTMLSpanElement>(null);
  useEffect(() => (value.current === null ? undefined : showSpeed(value.current)), []);
  return (
    <p className={styles.speed} data-testid="drive-speed" aria-label={tt('drive.speed.label')}>
      <span className={styles.speedValue} ref={value} />
      <span className={styles.speedUnit}>{tt('drive.speed.unit')}</span>
    </p>
  );
}
