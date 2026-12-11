import type { ReactNode } from 'react';
import { cx } from './cx.ts';
import { feedback, type FeedbackKind } from './feedback.ts';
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
  /** What the press sounds and feels like. Defaults to the plain tap. */
  readonly feedback?: FeedbackKind;
  /**
   * The one row on a screen that matters more than the others: taller, with
   * a larger title and its art given room.
   *
   * The founder's menu board of 10 December ranks its rows rather than
   * colouring them — one gold action at the top, half again the height of
   * the purple rows under it. `docs/refs/identity/README.md` says what we
   * take from it in as many words: "card weights, gold for the one
   * important action."
   */
  readonly hero?: boolean;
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
  feedback: kind = 'tap',
  hero = false,
  testId,
}: MenuRowProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.row, styles[tone], hero && styles.hero)}
      onClick={() => {
        feedback(kind);
        onClick();
      }}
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
      {/* Only when there is art. The slot is a fixed 64px and it used to be
          drawn empty, so a row with no art gave 64 of its pixels to nothing
          and the title wrapped early to pay for them. */}
      {art === undefined ? null : (
        <span className={styles.art} aria-hidden="true">
          {art}
        </span>
      )}
    </button>
  );
}
