/**
 * Free a memoised three.js object when it is really gone, not when React
 * only runs its cleanup and its effect again.
 *
 * A `useMemo` object freed in an effect cleanup is freed on a StrictMode
 * double run or an offscreen remount too, and the memo then hands back the
 * dead object: a disposed `BatchedMesh` draws with no matrices texture, and
 * the next pass that renders the scene (the city's reflection capture)
 * throws reading `image` of null. So the release waits a tick, and an
 * effect that runs again for the same object in that tick cancels it.
 */

import { useEffect, useRef } from 'react';

export function useReleased<T>(value: T, release: (value: T) => void): void {
  const pending = useRef(new Map<T, number>());
  const releaseRef = useRef(release);
  releaseRef.current = release;
  useEffect(() => {
    const held = pending.current;
    const timer = held.get(value);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      held.delete(value);
    }
    return () => {
      held.set(
        value,
        window.setTimeout(() => {
          held.delete(value);
          releaseRef.current(value);
        }, 0),
      );
    };
  }, [value]);
}
