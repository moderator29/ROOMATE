import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import { motionMs } from '../ui/motion.ts';
import { beginWorld, useWorldLoad } from '../perf/worldLoad.ts';
import { SceneLoading } from './SceneLoading.tsx';
import styles from './GameReveal.module.css';

/** After this long the card says the line is slow and offers a reload, in milliseconds. */
const SLOW_MS = 15_000;

/**
 * Longest the veil waits for the world. A slow phone still gets the game,
 * just without the clean first frame: the veil never traps a player. The
 * world ends its own wait sooner (`perf/WorldWarmUp.tsx`); this is for one
 * that never started.
 */
const MAX_HOLD_MS = 45_000;

function reload(): void {
  window.location.reload();
}

/**
 * The world appearing for the first time (IDENTITY.md §5, "first page to
 * game").
 *
 * The 3D scene mounts behind a veil that is the loading card the player was
 * just looking at, so the hand-over from loading to playing has no seam. The
 * veil lifts when the world says it is ready (`perf/worldLoad.ts`): the
 * player's raccoon in, the shaders built, the textures on the card and two
 * frames drawn. It then eases away while the world settles from a hair
 * larger to its true size.
 *
 * It used to lift two frames after the canvas existed, and everything the
 * first draw costs happened in full view: on a slowed-down machine the
 * player looked at a frozen, half-empty flat for longer than they had
 * looked at the loading card.
 */
export function GameReveal({ children }: { readonly children: ReactNode }): React.JSX.Element {
  const ready = useWorldLoad((s) => s.stage === 'ready');
  const [waitedOut, setWaitedOut] = useState(false);
  const [slow, setSlow] = useState(false);
  const [done, setDone] = useState(false);
  const open = ready || waitedOut;

  /* The next visit starts from nothing: this world goes with the screen. */
  useEffect(
    () => () => {
      beginWorld('code');
    },
    [],
  );

  useEffect(() => {
    if (open) return;
    const slowly = window.setTimeout(() => {
      setSlow(true);
    }, SLOW_MS);
    const enough = window.setTimeout(() => {
      setWaitedOut(true);
    }, MAX_HOLD_MS);
    return () => {
      window.clearTimeout(slowly);
      window.clearTimeout(enough);
    };
  }, [open]);

  /* Once open it stays open: a later crossing has a card of its own. */
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);
  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => {
      setDone(true);
    }, motionMs('--motion-reveal'));
    return () => {
      window.clearTimeout(timer);
    };
  }, [opened]);

  /* For whoever must know the world cannot be seen yet: the camera's first look reads it. */
  useLayoutEffect(() => {
    useWorldLoad.setState({ veilUp: !done });
    return () => {
      useWorldLoad.setState({ veilUp: false });
    };
  }, [done]);

  const phase = done ? 'done' : opened ? 'revealing' : 'holding';

  return (
    <div className={cx(styles.host, phase !== 'holding' && styles.live)}>
      {children}
      {phase === 'done' ? null : (
        <div
          className={cx(styles.veil, phase === 'revealing' && styles.veilOut)}
          data-testid="game-reveal"
          data-phase={phase}
        >
          <SceneLoading measured onReload={slow && !opened ? reload : undefined} />
        </div>
      )}
    </div>
  );
}
