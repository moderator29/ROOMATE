import { useEffect, useState } from 'react';
import { t } from '@roomate/content';
import { cx } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import styles from './FlatTips.module.css';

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
 * still telling someone to walk while they are walking. Once both are done
 * the profile remembers it and they never come back, unless the player asks
 * for them again in Settings.
 */
export function FlatTips({ hidden }: FlatTipsProps): React.JSX.Element | null {
  const coached = useProfile((s) => s.coached);
  const setCoached = useProfile((s) => s.setCoached);
  const stickSide = useProfile((s) => s.settings.stickSide);
  const action = useGameStore((s) => s.action);

  const [moved, setMoved] = useState(false);
  const [acted, setActed] = useState(false);
  const [gone, setGone] = useState(false);
  /** The move line has finished fading and is off screen for good. */
  const [moveGone, setMoveGone] = useState(false);

  useEffect(() => {
    if (coached || hidden || moved) return;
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
      if (MOVE_KEYS.has(e.code)) setMoved(true);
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
  }, [coached, hidden, moved]);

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
    const timer = window.setTimeout(() => {
      setMoveGone(true);
    }, FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [coached, moved]);

  // Both lessons landed: remember it, then let the last line fade out.
  useEffect(() => {
    if (coached || !moved || !acted) return;
    setCoached(true);
    const timer = window.setTimeout(() => {
      setGone(true);
    }, FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [coached, moved, acted, setCoached]);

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
