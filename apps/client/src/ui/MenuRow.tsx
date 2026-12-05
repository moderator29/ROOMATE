import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import styles from './MenuRow.module.css';

export type MenuRowTone = 'gold' | 'violet' | 'jade' | 'coral';

export interface MenuRowProps {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: ReactNode;
  readonly tone: MenuRowTone;
  readonly onClick: () => void;
  /** Character art, a trophy, anything that sits on the right. */
  readonly art?: ReactNode;
  readonly disabled?: boolean;
  readonly testId?: string;
}

/** One of the home screen's thumb-sized category rows. */
export function MenuRow({
  title,
  subtitle,
  icon,
  tone,
  onClick,
  art,
  disabled = false,
  testId,
}: MenuRowProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.row, styles[tone])}
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.subtitle}>{subtitle}</span>
      </span>
      <span className={styles.art} aria-hidden="true">
        {art}
      </span>
    </button>
  );
}
