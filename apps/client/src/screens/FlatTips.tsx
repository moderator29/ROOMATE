import { useEffect, useState } from 'react';
import { t } from '@roomate/content';
import { cx } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import styles from './FlatTips.module.css';
import { isTyping } from '../input/typing.ts';
import { useLeaving } from '../ui/leaving.ts';

/** A drag has to go somewhere before it counts as steering. */
const DRAG_PX = 14;

/** Keys that move the raccoon on a desktop. */
const MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/** How long the line stays on screen after the player has done the thing. */
const FADE_MS = 700;

export interface FlatTipsProps {
  /** The pause menu and the welcome tour each hide this: one teacher at a time. */
  readonly hidden: boolean;
}

/**
 * The two things nobody can guess: the stick and the action button.
 *
 * Each line clears itself the moment the player does that thing — a drag, a
 * movement key, a finished action — rather than on a timer, so it is never
 * still telling someone to walk while they are walking.
 *
 * The profile remembers the lesson as soon as the player has walked, not
 * once both are done: a player who walked and never happened to press the
 * action button was told to "drag to walk" again at the start of every
 * session, which is the one line nobody who has played needs. Whether this
 * session teaches at all is read once, when the flat opens, so remembering
 * it does not take the second line away halfway through.
 */
export function FlatTips({ hidden }: FlatTipsProps): React.JSX.Element | null {
  /* Read once: remembering the lesson mid-session must not cut it short. */
  const [remembered] = useState(() => useProfile.getState().coached);
  /* The tour has taught it already: the stick was walked with, or something used. */
  const coached = useProfile((s) => s.welcome.done.includes('move')) || remembered;
  const setCoached = useProfile((s) => s.setCoached);
  const stickSide = useProfile((s) => s.settings.stickSide);
  const action = useGameStore((s) => s.action);

  const leaving = useLeaving();
  const [moved, setMoved] = useState(false);
  const [acted, setActed] = useState(false);
  const [gone, setGone] = useState(false);
  /** The move line has finished fading and is off screen for good. */
  const [moveGone, setMoveGone] = useState(false);

  useEffect(() => {
    if (coached || hidden || moved || leaving) return;
    let from: { x: number; y: number } | null = null;
    const down = (e: PointerEvent): void => {
      from = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent): void => {
      if (from === null) return;
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > DRAG_PX) setMoved(true);
    };
    const up = (): void => {
      from = null;
    };
    const key = (e: KeyboardEvent): void => {
      if (MOVE_KEYS.has(e.code) && !isTyping(e.target)) setMoved(true);
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('keydown', key);
    };
  }, [coached, hidden, moved, leaving]);

  useEffect(() => {
    if (action !== null) setActed(true);
  }, [action]);

  /*
   * The first lesson landed: fade that line out and then take it off screen.
   *
   * Without this it kept rendering, merely styled as `done`, while the second
   * line came up — so the flat gave two instructions at once on a 390px
   * screen, which is the "what am I meant to do" confusion the founder
   * called out. One teacher, one line at a time.
   */
  useEffect(() => {
    if (coached || !moved) return;
    setCoached(true);
    const timer = window.setTimeout(() => {
      setMoveGone(true);
    }, FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [coached, moved, setCoached]);

  // Both lessons landed: let the last line fade out.
  useEffect(() => {
    if (coached || !moved || !acted) return;
    const timer = window.setTimeout(() => {
      setGone(true);
    }, FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [coached, moved, acted]);

  if (coached || hidden || gone) return null;

  return (
    <div className={styles.layer} data-testid="flat-tips" aria-live="polite">
      {moveGone ? null : (
        <p
          className={cx(styles.tip, styles.move, styles[stickSide], moved && styles.done)}
          data-testid="flat-tip-move"
        >
          {t('flat.tip.move')}
        </p>
      )}
      {moved ? (
        <p
          className={cx(
            styles.tip,
            styles.act,
            stickSide === 'left' ? styles.right : styles.left,
            acted && styles.done,
          )}
          data-testid="flat-tip-act"
        >
          {t('flat.tip.act')}
        </p>
      ) : null}
    </div>
  );
}
