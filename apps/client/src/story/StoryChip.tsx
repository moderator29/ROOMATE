/**
 * The one chip on screen while the raccoon walks.
 *
 * The founder's note of 10 December: the wait should be the content. A bar
 * is an apology for a wait — it says only that you are not playing yet. So
 * the journey is told instead: where you are going, which stretch of the
 * walk you are on, and one line about it.
 *
 * Built for a phone held sideways, which is 390 px tall, so it is a chip and
 * not a card: the beat ring (`BeatRing.tsx`, shared with "Finding people"),
 * the place and the stretch count, a line, and a skip. It reads
 * with the sound off — the line and the marks carry the whole story, and the
 * three accents in `storyBeat` / `storyNext` / `storyArrive` are the second
 * telling, never the only one.
 *
 * The skip makes no sound. Controls are silent in ROOMATE (standing rule, 9
 * December); the world is what makes noise.
 */

import { ChevronsRight } from '../ui/icons/index.ts';
import { j } from '@roomate/content';
import { BeatRing } from './BeatRing.tsx';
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
  /* A beat at its very end shows its tick for the moment before the next. */
  const ring = progress >= 0.97 ? 'done' : 'running';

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
      {/* Keyed by the stretch, so each beat arrives with its own entrance. */}
      <span key={index} className={styles.beat}>
        <BeatRing progress={progress} state={ring} />
        <span className={styles.words}>
          <span className={styles.head}>
            <span className={styles.place}>{place}</span>
            {total > 1 ? (
              <span className={styles.count}>
                {j('journey.go.beat', { done: index + 1, total })}
              </span>
            ) : null}
          </span>
          {line === null ? null : <span className={styles.line}>{line}</span>}
        </span>
      </span>

      <button type="button" className={styles.skip} onClick={onSkip} data-testid="story-skip">
        <ChevronsRight size={15} strokeWidth={2.8} aria-hidden="true" />
        <span className={styles.skipWord}>{j('journey.go.skip')}</span>
      </button>
    </div>
  );
}
