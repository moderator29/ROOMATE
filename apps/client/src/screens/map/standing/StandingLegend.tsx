/**
 * The map's key: the four ways a place can stand, and how many do (W-13).
 *
 * Each chip is a filter, and the line under them says what the chosen one
 * means. A standing no place has is drawn quiet and cannot be
 * pressed, so the key never offers a list of nothing.
 */

import { STANDING_COPY, type DestinationStanding } from '@roomate/content';
import { cx, feedback } from '../../../ui/index.ts';
import { StandingChip } from './StandingChip.tsx';
import styles from './standing.module.css';

export interface StandingLegendProps {
  readonly counts: readonly { readonly standing: DestinationStanding; readonly count: number }[];
  /** The standing the list is narrowed to, or null for every place. */
  readonly only: DestinationStanding | null;
  readonly onOnly: (standing: DestinationStanding | null) => void;
}

export function StandingLegend({ counts, only, onOnly }: StandingLegendProps): React.JSX.Element {
  const meaning = only === null ? 'Every place, however it stands.' : STANDING_COPY[only].meaning;
  return (
    <div className={styles.legend} data-testid="standing-legend">
      <ul className={styles.legendChips} aria-label="Map key">
        {counts.map(({ standing, count }) => (
          <li key={standing}>
            <button
              type="button"
              className={cx(styles.legendKey, only === standing && styles.legendKeyOn)}
              disabled={count === 0}
              aria-pressed={only === standing}
              onClick={() => {
                feedback('select');
                onOnly(only === standing ? null : standing);
              }}
              data-testid={`standing-filter-${standing}`}
            >
              <StandingChip standing={standing} count={count} />
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.legendMeaning} aria-live="polite">
        {meaning}
      </p>
    </div>
  );
}
