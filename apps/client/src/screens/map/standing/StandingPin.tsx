/**
 * A place on the plan, drawn the way it stands (W-13).
 *
 * Open is a solid light disc you can go to. Locked is the same place with a
 * padlock on its shoulder. Built is a dark disc with a firm edge: there, and
 * shut. Planned is hollow with a dashed edge and cannot be pressed for a
 * journey, only read.
 */

import type { ReactNode } from 'react';
import type { DestinationStanding } from '@roomate/content';
import { cx } from '../../../ui/index.ts';
import { StandingMark } from './StandingChip.tsx';
import styles from './standing.module.css';

export interface StandingPinProps {
  readonly standing: DestinationStanding;
  /** The place's own glyph, from `PlaceMark`'s set. */
  readonly glyph: ReactNode;
  readonly name: string;
  readonly picked?: boolean;
  readonly onPick?: () => void;
  readonly testId?: string;
}

export function StandingPin({
  standing,
  glyph,
  name,
  picked = false,
  onPick,
  testId,
}: StandingPinProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={cx(styles.pin, styles[`pin-${standing}`], picked && styles.pinPicked)}
      onClick={onPick}
      aria-pressed={picked}
      aria-label={name}
      data-standing={standing}
      data-testid={testId}
    >
      <span className={styles.pinGlyph} aria-hidden="true">
        {glyph}
      </span>
      {standing === 'locked' || standing === 'planned' ? (
        <span className={styles.pinBadge} aria-hidden="true">
          <StandingMark standing={standing} />
        </span>
      ) : null}
    </button>
  );
}
