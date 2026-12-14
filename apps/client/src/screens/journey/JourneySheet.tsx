/**
 * Your Journey, as a side sheet over the flat.
 *
 * A side sheet and not a bottom one: CLAUDE.md section 3. A phone held
 * sideways is 390px tall, so a panel that rose from the bottom would cover
 * the horizon and the raccoon standing on it. This comes in from the right,
 * over the right thumb, and leaves the middle of the screen alone.
 *
 * It is drawn into the body rather than where it is written, for the reason
 * `ui/Sheet.tsx` gives: the HUD's action bar is in its own stacking context
 * and would otherwise sit on top of the card's own close button.
 */

import { createPortal } from 'react-dom';
import { X } from '../../ui/icons/index.ts';
import { j } from '@roomate/content';
import { cx, feedback, usePresence } from '../../ui/index.ts';
import { useDismissable } from '../../ui/useDismissable.ts';
import { useProfile } from '../../state/profile.ts';
import { JourneyCard } from './JourneyCard.tsx';
import { useJourney } from './useJourney.ts';
import styles from './journey.module.css';

/** Must match the slide in `journey.module.css`. */
const EXIT_MS = 220;

export interface JourneySheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function JourneySheet({ open, onClose }: JourneySheetProps): React.JSX.Element | null {
  const panel = useDismissable(open, onClose);
  const { mounted, state } = usePresence(open, EXIT_MS);
  const characterId = useProfile((s) => s.characterId);
  const name = useProfile((s) => s.name);
  const view = useJourney();

  if (!mounted || !view) return null;
  const leaving = state === 'leaving';

  return createPortal(
    <>
      <div
        className={cx(styles.scrim, leaving && styles.scrimOut)}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cx(styles.sheet, leaving && styles.sheetOut)}
        role="dialog"
        aria-modal="true"
        aria-label={j('journey.title')}
        inert={leaving}
        tabIndex={-1}
        ref={panel}
        data-testid="journey-sheet"
      >
        <div className={styles.head}>
          <h2 className={styles.badge}>{j('journey.title')}</h2>
          <button
            type="button"
            className={styles.close}
            onClick={() => {
              feedback('none');
              onClose();
            }}
            aria-label={j('journey.close')}
            data-testid="journey-close"
          >
            <X size={20} strokeWidth={2.6} aria-hidden />
          </button>
        </div>
        <JourneyCard
          summary={view.summary}
          characterId={characterId}
          name={name}
          rent={view.rent}
          testId="journey-card"
        />
      </div>
    </>,
    document.body,
  );
}
