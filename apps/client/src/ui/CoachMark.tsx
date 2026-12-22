import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import { Button } from './Button.tsx';
import styles from './CoachMark.module.css';

/** Where the card sits, and which way its pointer leans. */
export type CoachAnchor = 'joystick' | 'actions' | 'needs' | 'quest' | 'pause' | 'centre';

/** The anchors whose card stands under the top bar. */
const UNDER_THE_BAR: readonly CoachAnchor[] = ['needs', 'quest', 'pause'];

export interface CoachMarkProps {
  readonly title: string;
  readonly line: string;
  readonly anchor: CoachAnchor;
  /** The button that clears the step. Omit when doing the thing clears it. */
  readonly actionLabel?: string | undefined;
  readonly onAction?: (() => void) | undefined;
  readonly skipLabel?: string | undefined;
  readonly onSkip?: (() => void) | undefined;
  readonly testId?: string | undefined;
  /** On its way out: it eases away and takes no more presses. */
  readonly leaving?: boolean | undefined;
}

/**
 * One instruction, anchored beside the control it is about.
 *
 * Two short lines and no more, so it never stands over the player's raccoon.
 * Nothing but its own keys takes a press: a thumb that lands on the words still
 * gets the stick under them.
 */
export function CoachMark({
  title,
  line,
  anchor,
  actionLabel,
  onAction,
  skipLabel,
  onSkip,
  testId,
  leaving = false,
}: CoachMarkProps): React.JSX.Element {
  return (
    <div
      className={cx(styles.host, styles[anchor])}
      data-testid={testId}
      data-world-rest=""
      data-leaving={leaving ? '' : undefined}
    >
      {/* One hanging from the top bar is a part of it, to the bubbles under it. */}
      <div
        className={styles.card}
        role="status"
        data-top-strip={UNDER_THE_BAR.includes(anchor) ? '' : undefined}
      >
        <span className={styles.pointer} aria-hidden />
        <p className={styles.heading}>{title}</p>
        <p className={styles.line}>{line}</p>
        <div className={styles.foot}>
          {skipLabel === undefined || onSkip === undefined ? null : (
            <button
              type="button"
              className={styles.skip}
              /* Backing out of the tour is still an answer. */
              onClick={() => {
                feedback('cancel');
                onSkip();
              }}
              data-testid="coach-skip"
            >
              {skipLabel}
            </button>
          )}
          {actionLabel === undefined || onAction === undefined ? null : (
            /* Ink, not gold: the gold on the screen is the thing to do in the room. */
            <Button size="s" variant="secondary" onClick={onAction} testId="coach-action">
              {actionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
