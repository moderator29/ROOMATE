/**
 * Mounted inside a world's canvas: it draws nothing while the world is
 * covered (`worldCovered.ts`), and wakes where it was. Everything it had on
 * the card stays there, so waking costs one ordinary frame.
 *
 * Two things three and the canvas would get wrong on their own. A canvas put
 * to rest sets its stopwatch back to nought, which would send everything
 * that moves by it back to its start: the time is kept. And a cover can lift
 * before the next frame is due: one is drawn there and then, so what is
 * uncovered is the place, never an empty canvas.
 *
 * A world still being got ready behind its door is left to finish first.
 */

import { useEffect } from 'react';
import { useStore } from '@react-three/fiber';
import { useWorldCovered } from './worldCovered.ts';
import { useWorldLoad, worldPending } from './worldLoad.ts';

export function RestWhenCovered(): null {
  const store = useStore();

  useEffect(() => {
    /* The time it went to rest at; null while it draws. */
    let restedAt: number | null = null;
    const settle = (): void => {
      const { clock, frameloop, setFrameloop, advance } = store.getState();
      const rest = useWorldCovered.getState().by > 0 && !worldPending();
      if (rest) {
        /* Coming back to the tab wakes every canvas; a covered one goes straight back to rest. */
        restedAt ??= clock.elapsedTime;
        if (frameloop !== 'never') setFrameloop('never');
        return;
      }
      if (restedAt === null) return;
      const elapsed = restedAt;
      restedAt = null;
      setFrameloop('always');
      clock.elapsedTime = elapsed;
      advance(performance.now() / 1000);
    };
    const stops = [
      useWorldCovered.subscribe(settle),
      useWorldLoad.subscribe(settle),
      store.subscribe((state, before) => {
        if (state.frameloop !== before.frameloop) settle();
      }),
    ];
    settle();
    return () => {
      for (const stop of stops) stop();
    };
  }, [store]);

  return null;
}
