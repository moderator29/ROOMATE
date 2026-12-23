/**
 * The card a story asks its question on: a scene's choice (`ChoiceSheet`) and
 * the flat's own events (`hud/EventSheet`) are the same part.
 *
 * Held upright it is under the thumb and `ChoiceFrame` keeps the player above
 * it; sideways it takes the right edge. It is never over him, so there is no
 * scrim: what he is deciding about is the thing to look at.
 */

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useRoomInSight } from '../perf/worldLoad.ts';
import type { IconComponent } from '../ui/icons/index.ts';
import { useGround } from '../kit/index.ts';
import { useWalking } from '../input/walking.ts';
import { useInputHold } from '../input/useInputHold.ts';
import { cx, prefersReducedMotion, vars } from '../ui/index.ts';
import { motionMs } from '../ui/motion.ts';
import { useComedyView } from './useComedyView.ts';
import styles from './choice.module.css';

export interface MoveCardProps {
  readonly title: string;
  readonly label: string;
  /** At the far end of the heading: how long there is, or a way out. */
  readonly aside?: ReactNode;
  readonly testId: string;
  readonly children: ReactNode;
}

/** Nobody is asked anything until the front door is off the room, nor while he is walking. */
export function MoveCard(props: MoveCardProps): React.JSX.Element | null {
  const inSight = useRoomInSight();
  const walking = useWalking((s) => s.walking);
  return inSight && !walking ? <StandingCard {...props} /> : null;
}

function StandingCard({ title, label, aside, testId, children }: MoveCardProps): React.JSX.Element {
  const card = useRef<HTMLElement | null>(null);
  const nudges = useComedyView((s) => s.nudges);
  const ground = useGround('clock', true);
  /* The stick rests while an answer is owed, by the one owner of rest. */
  useInputHold(true);

  /* Tells the speech layer how much of the right or bottom edge it takes. */
  useLayoutEffect(() => {
    const element = card.current;
    if (element === null) return;
    const root = document.documentElement;
    /*
     * Both read before either is written: a write between them had the page
     * laid out twice. The first is told by the browser itself, before the
     * card is painted, with no layout asked for on the way.
     */
    const measure = (): void => {
      const taken = window.innerWidth - element.getBoundingClientRect().left;
      const height = element.offsetHeight;
      root.style.setProperty('--comedy-sheet', `${String(Math.round(taken))}px`);
      root.style.setProperty('--comedy-sheet-height', `${String(height)}px`);
    };
    root.dataset['comedySheet'] = '';
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => {
      watch.disconnect();
      delete root.dataset['comedySheet'];
      root.style.removeProperty('--comedy-sheet-height');
      root.style.removeProperty('--comedy-sheet');
    };
  }, []);

  /* A press on a resting key: the card lifts and settles, once. */
  const answered = useRef(nudges);
  useEffect(() => {
    if (nudges === answered.current) return;
    answered.current = nudges;
    if (prefersReducedMotion()) return;
    card.current?.animate([{ translate: '0 0' }, { translate: '0 -8px' }, { translate: '0 0' }], {
      duration: motionMs('--motion-enter'),
      easing: 'ease-out',
    });
  }, [nudges]);

  /* Out of the HUD's own layer, or Go and the stick would stand on the answers. */
  return createPortal(
    <section
      ref={card}
      className={styles.sheet}
      {...ground}
      aria-label={label}
      data-move-card=""
      data-testid={testId}
    >
      <header className={styles.head}>
        <h2 className={styles.ask}>{title}</h2>
        {aside}
      </header>
      {children}
    </section>,
    document.body,
  );
}

export interface MoveAnswerProps {
  readonly icon: IconComponent;
  readonly label: string;
  /** What a reader hears, where the mark says more than the words. */
  readonly spoken?: string | undefined;
  /** A short figure at the far end: the odds, where there are any. */
  readonly end?: string | undefined;
  /** Its place in the list, for the order they arrive in. */
  readonly index: number;
  /** The key that only unfolds the rest. */
  readonly quiet?: boolean;
  readonly onPick: () => void;
  readonly testId: string;
}

/** One answer, whole, on a key as wide as the card. */
export function MoveAnswer({
  icon: Icon,
  label,
  spoken,
  end,
  index,
  quiet = false,
  onPick,
  testId,
}: MoveAnswerProps): React.JSX.Element {
  return (
    <li style={vars({ '--i': String(index) })}>
      <button
        type="button"
        className={cx(styles.answer, quiet && styles.quiet)}
        aria-label={spoken}
        onClick={onPick}
        data-testid={testId}
      >
        <Icon size={20} aria-hidden />
        {label}
        {end === undefined ? null : <span className={styles.end}>{end}</span>}
      </button>
    </li>
  );
}
