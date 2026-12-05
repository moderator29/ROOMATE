import styles from './Spinner.module.css';

export interface SpinnerProps {
  /** Diameter in pixels. */
  readonly size?: number;
  readonly label?: string;
}

/** A waiting state that is never a frozen screen. */
export function Spinner({ size = 28, label = 'Loading' }: SpinnerProps): React.JSX.Element {
  const thickness = Math.max(2, Math.round(size / 9));
  return (
    <span
      className={styles.spinner}
      role="status"
      aria-label={label}
      style={{ width: size, height: size, borderWidth: thickness }}
    />
  );
}
