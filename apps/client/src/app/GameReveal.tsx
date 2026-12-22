import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { cx } from '../ui/cx.ts';
import { motionMs } from '../ui/motion.ts';
import { beginWorld, useWorldLoad } from '../perf/worldLoad.ts';
import { isBack } from '../platform/comeBack.ts';
import { useDoorPhase } from '../threshold/doorPhase.ts';
import { SceneLoading } from './SceneLoading.tsx';
import styles from './GameReveal.module.css';

function reload(): void {
  window.location.reload();
}

/**
 * The world appearing for the first time (IDENTITY.md §5, "first page to
 * game").
 *
 * The 3D scene mounts behind the front door the player was just waiting at,
 * so the hand-over from loading to playing has no seam. The door opens when
 * the world says it is ready (`perf/worldLoad.ts`): the player's raccoon in,
 * the shaders built, the textures on the card and two frames drawn. The view
 * then steps through while the world settles to its true size. It never opens
 * onto an undrawn world: a long wait says so and offers a reload
 * (`threshold/doorPhase.ts`).
 *
 * It used to lift two frames after the canvas existed, and everything the
 * first draw costs happened in full view: on a slowed-down machine the
 * player looked at a frozen, half-empty flat for longer than they had
 * looked at the loading card.
 */
export function GameReveal({ children }: { readonly children: ReactNode }): React.JSX.Element {
  const ready = useWorldLoad((s) => s.stage === 'ready');
  const door = useDoorPhase(ready, 'first');
  const [done, setDone] = useState(false);

  /* The next visit starts from nothing: this world goes with the screen. */
  useEffect(
    () => () => {
      beginWorld('code');
    },
    [],
  );

  /* Once open it stays open: a later crossing has a card of its own. */
  const [opened, setOpened] = useState(false);
  if (ready && !opened) setOpened(true);
  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => {
      isBack();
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
          className={cx(styles.veil, phase === 'revealing' && styles.opening)}
          data-testid="game-reveal"
          data-phase={phase}
        >
          <SceneLoading measured open={opened} door={door} onReload={reload} />
        </div>
      )}
    </div>
  );
}
