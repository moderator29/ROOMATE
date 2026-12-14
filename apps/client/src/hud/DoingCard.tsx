/**
 * The card over the right thumb while the flat is doing something.
 *
 * It names the action and nothing else. It used to show the catalogue's
 * flavour line — "Carry six mugs in two hands. Expert." — which read as an
 * instruction telling the player what to do, next to a quest card that was
 * also giving them a job. And it counted out a percentage, so two unrelated
 * percentages sat on screen at once and neither said which was which.
 *
 * So: a kicker that says which of the two this is, the action's own name,
 * what it is being done to, a ring with no number on it, and the way out
 * named in words.
 *
 * It was `ActionPrompt`'s own and moved out here when the contextual panel
 * arrived: both draw the same card while the raccoon walks over, and two
 * copies of a card is how two cards drift apart.
 *
 * Sideways it is drawn for 390 pixels of height rather than squeezed into
 * them. It keeps the two things that say what is happening — the kicker and
 * the action's own name — and drops the third line, which named the object
 * the panel it came from is already naming two inches away. In
 * `docs/screens/presence/before-05-sitting-844x390.png` all three were
 * there, "Doing now" wrapped to two lines in the width a one-row card
 * leaves, and the card's bottom edge went off the screen. The card is wider
 * here and one rung deep, so neither can happen again.
 */

import { Footprints, Hand, X } from '../ui/icons/index.ts';
import { tap } from '../ui/index.ts';
import { useIsShort } from '../ui/useMediaQuery.ts';
import { cx } from '../ui/cx.ts';
import { ProgressRing } from './ProgressRing.tsx';
import styles from './hud.module.css';

export interface DoingCardProps {
  /** Which of the two this is: doing it now, or still on the way. */
  readonly kicker: string;
  readonly name: string;
  /** What it is being done to, written out: `the sink`. */
  readonly about: string | null;
  /** 0 to 1, or null when the wait is too short to be worth a ring. */
  readonly progress: number | null;
  readonly onStop: () => void;
  readonly stopLabel: string;
  readonly testId: string;
  readonly walking?: boolean;
  /** The mark shown in place of a ring: footprints for a walk, a hand for a beat. */
  readonly mark?: 'walk' | 'beat';
}

export function DoingCard({
  kicker,
  name,
  about,
  progress,
  onStop,
  stopLabel,
  testId,
  walking,
  mark,
}: DoingCardProps): React.JSX.Element {
  const short = useIsShort();
  return (
    <div className={cx(styles.card, styles.running)} data-testid={testId}>
      {progress === null ? (
        <span className={styles.walkMark} aria-hidden>
          {mark === 'beat' ? <Hand size={22} /> : <Footprints size={22} />}
        </span>
      ) : (
        <ProgressRing value={progress} label={name} showValue={false} />
      )}
      <span className={styles.doingText}>
        <span className={styles.doingKicker}>{kicker}</span>
        <span className={styles.doingName}>{name}</span>
        {short || about === null ? null : <span className={styles.runningLabel}>{about}</span>}
      </span>
      <button
        type="button"
        className={styles.stopButton}
        onClick={() => {
          tap();
          onStop();
        }}
        data-testid={walking === true ? 'approach-cancel' : 'action-cancel'}
      >
        <X size={18} aria-hidden />
        <span>{stopLabel}</span>
      </button>
    </div>
  );
}
