import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion.ts';

export type FlashDirection = 'up' | 'down' | null;

/**
 * Which way a number just moved, for the few hundred milliseconds after it
 * moved.
 *
 * A balance that changes from 250 to 510 with no animation is a number
 * swapping places; the same change with a green flash and a bump is coins
 * arriving. This hook is the "it just went up" half — the count-up in
 * `useCountUp` is the other half, and the HUD uses both together.
 *
 * Returns null the rest of the time, and under reduced motion.
 */
export function useFlashOnChange(value: number, holdMs = 700): FlashDirection {
  const previous = useRef(value);
  const [direction, setDirection] = useState<FlashDirection>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = value;
    if (value === before) return;
    if (prefersReducedMotion()) return;

    setDirection(value > before ? 'up' : 'down');
    const timer = window.setTimeout(() => {
      setDirection(null);
    }, holdMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [value, holdMs]);

  return direction;
}
