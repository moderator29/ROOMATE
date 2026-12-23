import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.ts';

/**
 * Ease a number towards its target instead of snapping to it.
 *
 * Coins, XP and stats all land through here, so a reward reads as something
 * that happened rather than a value that changed. Reduced motion jumps
 * straight to the target. `opensAt` is what it reads as it first appears: a
 * panel that opens on its numbers gives nought, and they run up to be read.
 */
export function useCountUp(target: number, durationMs = 650, opensAt = target): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : opensAt));
  const from = useRef(opensAt);
  const frame = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion() || durationMs <= 0) {
      from.current = target;
      setValue(target);
      return;
    }

    const start = performance.now();
    const origin = from.current;
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(origin + (target - origin) * eased);
      setValue(next);
      if (t < 1) {
        frame.current = requestAnimationFrame(step);
      } else {
        from.current = target;
      }
    };
    frame.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame.current);
      from.current = target;
    };
  }, [target, durationMs]);

  return value;
}
