/**
 * A wait with words on it.
 *
 * A spinning ring says something is happening; it does not say what, and on
 * a slow connection that is the difference between waiting and wondering
 * whether the game has died. This pairs the ring with a line that names the
 * thing being waited for, and an optional second line for the part that is
 * slow.
 */

import { Spinner } from './Spinner.tsx';
import styles from './LoadingState.module.css';

export interface LoadingStateProps {
  /** What is being waited for, in a few words: "Loading the flat". */
  readonly title: string;
  /** Optional second line: why it is taking a moment. */
  readonly line?: string;
  readonly size?: number;
  readonly testId?: string;
}

export function LoadingState({
  title,
  line,
  size = 32,
  testId,
}: LoadingStateProps): React.JSX.Element {
  return (
    <div className={styles.wait} data-testid={testId}>
      <Spinner size={size} label={title} />
      <h3 className={styles.title}>{title}</h3>
      {line === undefined ? null : <p className={styles.line}>{line}</p>}
    </div>
  );
}
