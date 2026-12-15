/**
 * The beat ring: one component for every wait story mode tells.
 *
 * STORY-MODE.md §2: "On its left, a dashed ring that fills clockwise as the
 * beat runs. On completion the fill turns green, the ring becomes a white
 * tick, and it flashes once." The journey chip and the "Finding people" chip
 * both draw it, so the two waits read as one technique.
 *
 * Built to be swapped: when the new identity's icon and motion parts land
 * (Lane 25), this is the one file that changes for both chips.
 */

import { Check, RotateCw } from '../ui/icons/index.ts';
import { cx, vars } from '../ui/index.ts';
import styles from './beat.module.css';

export type BeatRingState = 'running' | 'holding' | 'done' | 'failed';

interface BeatRingProps {
  /** 0 to 1 through the beat. */
  readonly progress: number;
  readonly state: BeatRingState;
}

/** The circle's radius in its 24-unit box; the stroke sits on it. */
const R = 9.5;
const LENGTH = 2 * Math.PI * R;

export function BeatRing({ progress, state }: BeatRingProps): React.JSX.Element {
  const run = Math.min(1, Math.max(0, progress));
  return (
    <span
      className={cx(
        styles.ring,
        state === 'done' && styles.done,
        state === 'holding' && styles.holding,
        state === 'failed' && styles.failed,
      )}
      style={vars({ '--beat-left': String(LENGTH * (1 - run)), '--beat-length': String(LENGTH) })}
      aria-hidden="true"
      data-ring={state}
    >
      <svg viewBox="0 0 24 24" className={styles.svg}>
        <circle className={styles.track} cx="12" cy="12" r={R} />
        <circle className={styles.fill} cx="12" cy="12" r={R} />
      </svg>
      {state === 'done' ? <Check className={styles.icon} size={14} strokeWidth={3.2} /> : null}
      {state === 'failed' ? <RotateCw className={styles.icon} size={13} strokeWidth={2.8} /> : null}
    </span>
  );
}
