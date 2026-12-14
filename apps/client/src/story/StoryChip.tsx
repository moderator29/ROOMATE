/**
 * The one chip on screen while the raccoon walks.
 *
 * The founder's note of 10 December: the wait should be the content. A bar
 * is an apology for a wait — it says only that you are not playing yet. So
 * the journey is told instead: where you are going, which stretch of the
 * walk you are on, and one line about it.
 *
 * Built for a phone held sideways, which is 390 px tall, so it is a chip and
 * not a card: a name, a row of stretch marks, a line, and a skip. It reads
 * with the sound off — the line and the marks carry the whole story, and the
 * three accents in `storyBeat` / `storyNext` / `storyArrive` are the second
 * telling, never the only one.
 *
 * The skip makes no sound. Controls are silent in ROOMATE (standing rule, 9
 * December); the world is what makes noise.
 */

import { ChevronsRight } from '../ui/icons/index.ts';
import { j } from '@roomate/content';
import { cx, vars } from '../ui/index.ts';
import styles from './story.module.css';

export interface StoryChipProps {
  /** Where the raccoon is going, in the player's words. */
  readonly place: string;
  /** This stretch's line. Null while a leg has no words. */
  readonly line: string | null;
  /** Which stretch is running, counted from zero. */
  readonly index: number;
  /** How far through this stretch, 0 to 1. */
  readonly progress: number;
  readonly total: number;
  readonly onSkip: () => void;
  readonly testId?: string;
}

export function StoryChip({
  place,
  line,
  index,
  progress,
  total,
  onSkip,
  testId,
}: StoryChipProps): React.JSX.Element {
  const marks = Array.from({ length: Math.max(1, total) }, (_, i) => i);

  return (
    <div
      className={styles.chip}
      role="status"
      aria-label={j('journey.go.aria', { place })}
      data-testid={testId}
      /* Which stretch, for the end-to-end specs to wait on a turn. */
      data-beat={String(index)}
      data-beats={String(total)}
    >
      <p className={styles.head}>
        <span className={styles.place}>{place}</span>
        <span className={styles.count}>{j('journey.go.beat', { done: index + 1, total })}</span>
      </p>

      <ol className={styles.marks} aria-hidden="true">
        {marks.map((i) => (
          <li
            key={i}
            className={cx(styles.mark, i < index && styles.passed, i === index && styles.walking)}
            style={
              i === index
                ? vars({ '--run': String(Math.min(1, Math.max(0, progress))) })
                : undefined
            }
          >
            <span className={styles.markFill} />
          </li>
        ))}
      </ol>

      {line === null ? null : <p className={styles.line}>{line}</p>}

      <button type="button" className={styles.skip} onClick={onSkip} data-testid="story-skip">
        <ChevronsRight size={15} strokeWidth={2.8} aria-hidden="true" />
        {j('journey.go.skip')}
      </button>
    </div>
  );
}
