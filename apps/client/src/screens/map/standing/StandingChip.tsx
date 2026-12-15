/**
 * How a place stands, in one chip: a mark and a word (W-13).
 *
 * Told by shape as well as by tone, so it reads without colour: an open door,
 * a padlock, a building, a set square. Planned is drawn with a dashed edge,
 * the way a plan is.
 */

import { Building2, DoorOpen, DraftingCompass, Lock } from '../../../ui/icons/index.ts';
import { STANDING_COPY, type DestinationStanding } from '@roomate/content';
import { cx } from '../../../ui/index.ts';
import styles from './standing.module.css';

const MARK: Readonly<Record<DestinationStanding, typeof Lock>> = {
  open: DoorOpen,
  locked: Lock,
  built: Building2,
  planned: DraftingCompass,
};

export interface StandingChipProps {
  readonly standing: DestinationStanding;
  /** A count beside the word, for the legend. */
  readonly count?: number;
  readonly testId?: string;
}

export function StandingChip({ standing, count, testId }: StandingChipProps): React.JSX.Element {
  const Mark = MARK[standing];
  return (
    <span
      className={cx(styles.chip, styles[standing])}
      data-standing={standing}
      data-testid={testId}
    >
      <Mark size={16} strokeWidth={2.4} aria-hidden />
      <span>{STANDING_COPY[standing].label}</span>
      {count === undefined ? null : <span className={styles.count}>{count}</span>}
    </span>
  );
}

/** The mark alone, for a pin's corner. */
export function StandingMark({
  standing,
}: {
  readonly standing: DestinationStanding;
}): React.JSX.Element {
  const Mark = MARK[standing];
  return <Mark size={12} strokeWidth={2.6} aria-hidden />;
}
