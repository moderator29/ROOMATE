/**
 * The pill a raccoon is offered when he walks up to something: a counter, a
 * desk, a bed, the way off a flight.
 *
 * Two elements on purpose. The outer one only says where the pill stands;
 * the button inside only says what kind of control it is. A control brings
 * `position: relative` with it for its 44 px reach, and with places loaded
 * late that sheet can land after this one, which dropped the pill off the
 * bottom left corner of the screen. Apart, no load order can move it.
 */

import { tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { useCountedPrompt } from './promptsUp.ts';
import styles from './prompt.module.css';

export interface PromptPillProps {
  readonly icon: React.ReactNode;
  readonly label: string;
  /** A quieter second line. */
  readonly note?: string | undefined;
  /** Quiet rather than lit: there is nothing to do here yet. */
  readonly shut?: boolean;
  readonly testId: string;
  /** What it belongs to, as `data-` attributes for the specs. */
  readonly data?: Readonly<Record<`data-${string}`, string>>;
  readonly onPress: () => void;
}

export function PromptPill({
  icon,
  label,
  note,
  shut = false,
  testId,
  data,
  onPress,
}: PromptPillProps): React.JSX.Element {
  useCountedPrompt();
  return (
    <div className={styles.prompt}>
      <button
        type="button"
        className={cx(styles.key, shut && styles.shut)}
        data-testid={testId}
        {...data}
        onClick={() => {
          tap();
          onPress();
        }}
      >
        <span className={styles.icon}>{icon}</span>
        <span className={styles.text}>
          <span>{label}</span>
          {note === undefined ? null : <span className={styles.note}>{note}</span>}
        </span>
      </button>
    </div>
  );
}
