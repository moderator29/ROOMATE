import { cx } from '../ui/cx.ts';
import { vars } from '../ui/style.ts';
import styles from './Progress.module.css';

export type ProgressTone = 'plain' | 'earned' | 'ok' | 'warn' | 'bad';

export interface ProgressProps {
  /** What is filling: "Rent saved", "Loading the flat". */
  readonly label: string;
  /** 0 to 1. Leave out while the length of the wait is not known. */
  readonly value?: number | undefined;
  /** The figure at the far end of the label: "3 of 5", "62%". */
  readonly detail?: string | undefined;
  readonly tone?: ProgressTone;
  /** Draw only the bar; the label is still read out. */
  readonly bare?: boolean;
  readonly testId?: string | undefined;
}

/** How far along something is. With no value it runs, never sits empty. */
export function Progress({
  label,
  value,
  detail,
  tone = 'plain',
  bare = false,
  testId,
}: ProgressProps): React.JSX.Element {
  const known = value !== undefined;
  const share = known ? Math.min(1, Math.max(0, value)) : 0;
  return (
    <div className={styles.progress} data-testid={testId}>
      {bare ? null : (
        <div className={styles.head}>
          <span className={styles.label}>{label}</span>
          {detail === undefined ? null : <span className={styles.detail}>{detail}</span>}
        </div>
      )}
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={known ? Math.round(share * 100) : undefined}
        aria-valuetext={detail}
      >
        <div
          className={cx(styles.fill, styles[tone], !known && styles.running)}
          data-working={known ? undefined : ''}
          style={known ? vars({ '--rm-share': String(share) }) : undefined}
        />
      </div>
    </div>
  );
}
