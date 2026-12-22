import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import { Button } from './Button.tsx';
import styles from './CoachMark.module.css';

/** Where the card sits, and which way its pointer leans. */
export type CoachAnchor = 'joystick' | 'actions' | 'needs' | 'quest' | 'pause' | 'centre';

export interface CoachMarkProps {
  readonly title: string;
  readonly line: string;
  readonly anchor: CoachAnchor;
  /** The button that clears the step. Omit when doing the thing clears it. */
  readonly actionLabel?: string | undefined;
  readonly onAction?: (() => void) | undefined;
  readonly skipLabel?: string | undefined;
  readonly onSkip?: (() => void) | undefined;
  /** Counting from one, for the progress dots. */
  readonly stepNumber: number;
  readonly stepCount: number;
  readonly progressLabel: string;
  readonly testId?: string | undefined;
  /** On its way out: it eases away and takes no more presses. */
  readonly leaving?: boolean | undefined;
}

/**
 * One instruction, anchored beside the control it is about.
 *
 * The host never takes pointer events, so a mark that teaches movement can sit
 * on screen while the player moves. Only the card itself is touchable.
 */
export function CoachMark({
  title,
  line,
  anchor,
  actionLabel,
  onAction,
  skipLabel,
  onSkip,
  stepNumber,
  stepCount,
  progressLabel,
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
      <div className={styles.card} role="status">
        <span className={styles.pointer} aria-hidden />
        <p className={styles.heading}>{title}</p>
        <p className={styles.line}>{line}</p>
        <div className={styles.foot}>
          <ol className={styles.dots} aria-label={progressLabel}>
            {Array.from({ length: stepCount }, (_unused, index) => (
              <li
                key={index}
                className={cx(styles.dot, index < stepNumber && styles.filled)}
                {...(index === stepNumber - 1 ? { 'aria-current': 'step' as const } : {})}
              />
            ))}
          </ol>
          {actionLabel === undefined || onAction === undefined ? null : (
            <Button
              size="s"
              /* The Button answers the press itself. This used to add a
                 second buzz of its own on top of that one. */
              onClick={onAction}
              testId="coach-action"
            >
              {actionLabel}
            </Button>
          )}
        </div>
        {skipLabel === undefined || onSkip === undefined ? null : (
          <button
            type="button"
            className={styles.skip}
            /* Backing out of the tour is still an answer, and this control
               was the one press in the kit that made no sound at all. */
            onClick={() => {
              feedback('cancel');
              onSkip();
            }}
            data-testid="coach-skip"
          >
            {skipLabel}
          </button>
        )}
      </div>
    </div>
  );
}
