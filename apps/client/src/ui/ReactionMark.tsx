/**
 * A reaction: the mark that floats over a raccoon's head when he feels
 * something about what just happened.
 *
 * The founder's experience references say this louder than they say anything
 * else — nine of fifteen frames draw the state of a conversation *above the
 * head*, because at our camera distance a body cannot carry it. The register
 * for those references is also exact about the part that is easy to get
 * wrong: a spoken line and a reaction are two marks doing two different
 * jobs, and collapsing them into one loses both.
 *
 * So this is deliberately nothing like `SpeechBubble`:
 *
 * - A bubble is a rounded rectangle of words with a tail. It says *what* was
 *   said, and only the speaker has one.
 * - A reaction is a round plate with one drawn glyph and a short stem of
 *   dots under it. It says *how that landed*, and the watchers have them.
 *
 * `CLAUDE.md` §6 forbids emoji, and the reference register repeats it: the
 * glyphs here are drawn by us, in the game's own palette, as paths — not an
 * icon font, not a system emoji, and not Lucide, which is for things that
 * are genuinely icons on a control rather than a feeling over an animal.
 *
 * The vocabulary is `EmoteMark`, the same four the protocol already carries
 * and the emote button already raises, so the player's own reaction, a
 * roommate's, and the one the server will broadcast are one language.
 */

import type { EmoteMark } from '@roomate/shared';
import { cx } from './cx.ts';
import styles from './ReactionMark.module.css';
import { familyStroke } from './icons/family.tsx';

export interface ReactionMarkProps {
  readonly mark: EmoteMark;
  /** What a screen reader says. Composed by the caller, who knows the name. */
  readonly label: string;
  /** Mid-fade, on the way out. */
  readonly leaving?: boolean;
  /** Small is the watcher's mark; the one over the player's own head is not. */
  readonly size?: 'm' | 's';
  /**
   * Drop the stem.
   *
   * The stem is what ties a mark to the head under it. In a list there is no
   * head under it — the roster draws the plate beside a name — and the dots
   * there read as a smudge rather than as a tie.
   */
  readonly plain?: boolean;
  readonly testId?: string;
}

/** The family's optical stroke at the glyph's 22 px (IDENTITY.md §2). */
const MARK_STROKE = familyStroke(22);

/** The drawn glyphs. One viewBox, so every mark has the same optical weight. */
function Glyph({ mark }: { readonly mark: EmoteMark }): React.JSX.Element {
  switch (mark) {
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" className={styles.glyph} aria-hidden focusable="false">
          <path d="M12 20.6C6 16.5 3 13.3 3 9.9 3 7.2 5.1 5.2 7.7 5.2c1.7 0 3.2.8 4.3 2.2 1.1-1.4 2.6-2.2 4.3-2.2C18.9 5.2 21 7.2 21 9.9c0 3.4-3 6.6-9 10.7Z" />
        </svg>
      );
    case 'alert':
      return (
        <svg viewBox="0 0 24 24" className={styles.glyph} aria-hidden focusable="false">
          <path d="M12 3.2c1.4 0 2.5 1.2 2.4 2.6l-.6 7.6a1.81 1.81 0 0 1-3.6 0l-.6-7.6C9.5 4.4 10.6 3.2 12 3.2Z" />
          <circle cx="12" cy="19" r="2.4" />
        </svg>
      );
    case 'question':
      return (
        <svg viewBox="0 0 24 24" className={styles.glyph} aria-hidden focusable="false">
          <path
            d="M8.2 8.1c0-2.3 1.8-3.9 4-3.9s3.9 1.6 3.9 3.6c0 1.8-1.1 2.7-2.5 3.7-1 .8-1.4 1.5-1.4 2.7"
            fill="none"
            strokeWidth={MARK_STROKE}
            strokeLinecap="round"
          />
          <circle cx="12.2" cy="18.6" r="2.1" />
        </svg>
      );
    case 'zzz':
      return (
        <svg viewBox="0 0 24 24" className={styles.glyph} aria-hidden focusable="false">
          {/* Two, not three. Three z's inside a 34px plate merged into a
              scribble at the size this is actually read. */}
          <g fill="none" strokeWidth={MARK_STROKE} strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4.2,13.6 11.6,13.6 4.2,20.2 11.6,20.2" />
            <polyline points="13.2,4.4 19.6,4.4 13.2,9.8 19.6,9.8" />
          </g>
        </svg>
      );
  }
}

export function ReactionMark({
  mark,
  label,
  leaving = false,
  size = 'm',
  plain = false,
  testId,
}: ReactionMarkProps): React.JSX.Element {
  return (
    <span
      className={cx(styles.mark, styles[mark], size === 's' && styles.small, leaving && styles.out)}
      role="img"
      aria-label={label}
      data-testid={testId}
    >
      <span className={styles.plate}>
        <Glyph mark={mark} />
      </span>
      {/* The stem: what ties the mark to the head under it, so a crowded room
          still reads. Two dots, not a tail — a tail is the bubble's. */}
      {plain ? null : (
        <span className={styles.stem} aria-hidden="true">
          <i className={styles.dotBig} />
          <i className={styles.dotSmall} />
        </span>
      )}
    </span>
  );
}
