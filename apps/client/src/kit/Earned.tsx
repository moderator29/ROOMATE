import { createPortal } from 'react-dom';
import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import { haptic } from '../ui/haptics.ts';
import { useCountUp } from '../ui/useCountUp.ts';
import { useDismissable } from '../ui/useDismissable.ts';
import { usePresence } from '../ui/usePresence.ts';
import { formatCoinsFull } from '@roomate/content';
import { Button } from './Button.tsx';
import styles from './Earned.module.css';

/** Must match `--rm-dur-base`, the exit in Earned.module.css. */
/** Must match `--rm-dur-exit`, which the way out runs on. */
const EXIT_MS = 180;

/**
 * reward    coins that came in: the figure counts up.
 * purchase  a thing now owned: its picture is the point.
 * level     a level or a rank reached: the figure is the level.
 * streak    days in a row kept: the figure is the count.
 */
export type EarnedKind = 'reward' | 'purchase' | 'level' | 'streak';

export interface EarnedProps {
  readonly open: boolean;
  readonly kind: EarnedKind;
  /** What happened, in a few words: "Chore paid", "Day 5", "It is yours". */
  readonly title: string;
  /** One line under it. */
  readonly detail?: string | undefined;
  /** Coins, in minor units, for a reward: counted up from zero. */
  readonly amountMinor?: number | undefined;
  /** The figure for a level or a streak: "5", "12". */
  readonly figure?: string | undefined;
  /** The thing itself: a `Thumb`, a `Portrait`, a `RaccoonStage`. */
  readonly picture?: ReactNode;
  /** The word on the gold key. One to three words. */
  readonly actionLabel: string;
  /** Pressed the key, the scrim or Escape. */
  readonly onDone: () => void;
  /**
   * Called once as the moment lands. Controls are silent; something earned
   * may sound, and the screen that owns the event strikes it here.
   */
  readonly onLand?: (() => void) | undefined;
  readonly testId?: string | undefined;
}

/**
 * The earned moment: the one celebration the game has, for a reward, a
 * purchase, a level and a streak alike. Gold, the spring curve and a huge
 * figure are kept for this and nothing else, which is what makes it land.
 *
 * It is short and it never traps: one press anywhere ends it.
 */
export function Earned({
  open,
  kind,
  title,
  detail,
  amountMinor,
  figure,
  picture,
  actionLabel,
  onDone,
  onLand,
  testId,
}: EarnedProps): React.JSX.Element | null {
  const panel = useDismissable(open, onDone);
  const { mounted, state } = usePresence(open, EXIT_MS);
  const counted = useCountUp(open ? (amountMinor ?? 0) : 0);

  /* Once per opening: a new callback identity must not strike it again. */
  const land = useRef(onLand);
  land.current = onLand;
  useEffect(() => {
    if (!open) return;
    haptic('confirm');
    land.current?.();
  }, [open]);

  if (!mounted) return null;
  const leaving = state === 'leaving';
  const big = amountMinor !== undefined ? `+${formatCoinsFull(counted)}` : (figure ?? null);

  return createPortal(
    <div
      className={cx(styles.layer, leaving && styles.leaving)}
      data-rm="ink"
      data-kind={kind}
      onClick={onDone}
    >
      <div
        className={styles.moment}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={panel}
        inert={leaving}
        data-testid={testId}
      >
        <div className={styles.burst} aria-hidden="true">
          <span className={styles.disc} />
          {picture === undefined || picture === null ? null : (
            <span className={styles.picture}>{picture}</span>
          )}
        </div>
        {big === null ? null : <p className={styles.figure}>{big}</p>}
        <h2 className={styles.title}>{title}</h2>
        {detail === undefined ? null : <p className={styles.detail}>{detail}</p>}
        <div className={styles.action}>
          <Button variant="primary" size="l" block onClick={onDone} feedback="confirm">
            {actionLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
