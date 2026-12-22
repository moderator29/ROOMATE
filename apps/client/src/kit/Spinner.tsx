import { cx } from '../ui/cx.ts';
import styles from './Spinner.module.css';

export interface SpinnerProps {
  readonly size?: 's' | 'm' | 'l';
  /** What is being waited for. Read out; not drawn. */
  readonly label: string;
}

/** A ring in the colour of the text beside it. Every wait has one. */
export function Spinner({ size = 'm', label }: SpinnerProps): React.JSX.Element {
  return (
    <span
      className={cx(styles.spinner, styles[size])}
      role="status"
      aria-label={label}
      data-working=""
    />
  );
}
