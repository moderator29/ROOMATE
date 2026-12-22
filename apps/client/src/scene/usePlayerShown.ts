import { useCallback, useLayoutEffect, useRef } from 'react';
import { placeComing } from '../perf/worldLoad.ts';

/**
 * The player's own raccoon is part of the place itself: no door opens onto
 * a place he cannot be seen in (a mall with nobody in it, 22 December).
 * Returns what says he can be seen (`ModelBoundary`, `onShown`). If that is
 * never said, his door stays shut and offers another try. Everybody else
 * may come late.
 */
export function usePlayerShown(player: boolean): () => void {
  const shown = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (!player) return;
    const here = placeComing();
    shown.current = here;
    return here;
  }, [player]);
  return useCallback(() => shown.current?.(), []);
}
