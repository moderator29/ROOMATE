import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import { motionMs } from '../ui/motion.ts';
import { FlowMark } from './FlowMark.tsx';
import styles from './GameReveal.module.css';

/**
 * Longest the veil waits for the world. A slow phone still gets the game,
 * just without the clean first frame: the veil never traps a player.
 */
const MAX_HOLD_MS = 8000;

/**
 * The world appearing for the first time (IDENTITY.md §5, "first page to
 * game").
 *
 * The 3D scene mounts behind a veil that looks exactly like the loading card
 * the player was just looking at, so the hand-over from loading to playing
 * has no seam. The veil waits for the scene's canvas and two painted frames
 * (the first frame of a WebGL scene is often still empty), then eases away
 * while the world settles from a hair larger to its true size.
 */
export function GameReveal({ children }: { readonly children: ReactNode }): React.JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'holding' | 'revealing' | 'done'>('holding');

  useEffect(() => {
    const root = host.current;
    if (root === null) return;
    let raf = 0;
    let timer = 0;
    let finished = false;

    const reveal = (): void => {
      if (finished) return;
      finished = true;
      observer.disconnect();
      window.clearTimeout(timer);
      setPhase('revealing');
      timer = window.setTimeout(() => {
        setPhase('done');
      }, motionMs('--motion-reveal'));
    };

    const afterTwoFrames = (): void => {
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(reveal);
      });
    };

    const observer = new MutationObserver(() => {
      if (root.querySelector('canvas') !== null) {
        observer.disconnect();
        afterTwoFrames();
      }
    });

    if (root.querySelector('canvas') === null) {
      observer.observe(root, { childList: true, subtree: true });
    } else {
      afterTwoFrames();
    }
    timer = window.setTimeout(reveal, MAX_HOLD_MS);

    return () => {
      finished = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={host} className={cx(styles.host, phase !== 'holding' && styles.live)}>
      {children}
      {phase === 'done' ? null : (
        <div
          className={cx(styles.veil, phase === 'revealing' && styles.veilOut)}
          aria-hidden="true"
          data-testid="game-reveal"
          data-phase={phase}
        >
          <FlowMark />
        </div>
      )}
    </div>
  );
}
