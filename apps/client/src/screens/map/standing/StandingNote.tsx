/**
 * What a place panel says where the ways to go would be (W-13).
 *
 * An open place gets nothing from here: its journeys speak for themselves.
 * Anything else gets its standing, the plain reason there is no "Go", and,
 * for a locked place, the one thing that opens it.
 */

import { KeyRound } from '../../../ui/icons/index.ts';
import type { StandingView } from '@roomate/sim';
import { StandingChip } from './StandingChip.tsx';
import styles from './standing.module.css';

export interface StandingNoteProps {
  readonly view: StandingView;
}

export function StandingNote({ view }: StandingNoteProps): React.JSX.Element | null {
  if (view.standing === 'open' || view.instead === null) return null;
  return (
    <div className={styles.note} role="status" data-testid="standing-note">
      <StandingChip standing={view.standing} />
      <p className={styles.noteLine}>{view.instead}</p>
      {view.how === null ? null : (
        <p className={styles.noteHow} data-testid="standing-how">
          <KeyRound size={16} strokeWidth={2.4} aria-hidden />
          <span>{view.how}</span>
        </p>
      )}
    </div>
  );
}
