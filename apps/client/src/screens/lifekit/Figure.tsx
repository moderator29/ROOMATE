/**
 * The one figure a summary is for: a kicker, the value, and a line or two
 * that says what it means. The value is whatever the screen hands in (an
 * amount through `Coins`, a time, a count), so this owns the type and the
 * spacing and nothing about the number.
 */

import type { ReactNode } from 'react';
import styles from './lifekit.module.css';

export interface FigureProps {
  readonly label: string;
  readonly value: ReactNode;
  /** Short lines under the value, quiet type. */
  readonly notes?: readonly ReactNode[];
  readonly testId?: string;
}

export function Figure({ label, value, notes = [], testId }: FigureProps): React.JSX.Element {
  return (
    <div className={styles.figure} data-testid={testId}>
      <span className={styles.kicker}>{label}</span>
      <span className={styles.value}>{value}</span>
      {notes.map((note, index) => (
        // Notes are a fixed handful of lines in a fixed order.
        <span key={index} className={styles.note}>
          {note}
        </span>
      ))}
    </div>
  );
}
