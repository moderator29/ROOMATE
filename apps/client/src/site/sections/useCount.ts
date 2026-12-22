/**
 * A number that runs to its next value instead of jumping. It writes the
 * text itself, so a count never renders React, and it takes under half a
 * second. With less motion asked for it simply changes.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { lessMotion } from '../day/useScene.ts';

const RUN_MS = 420;

export function useCount(value: number): RefObject<HTMLSpanElement | null> {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useEffect(() => {
    const node = ref.current;
    const from = shown.current;
    if (node === null) return;
    if (from === value || lessMotion()) {
      shown.current = value;
      node.textContent = String(value);
      return;
    }
    let frame = 0;
    let began = 0;
    const step = (now: number): void => {
      if (began === 0) began = now;
      const t = Math.min(1, (now - began) / RUN_MS);
      shown.current = Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      node.textContent = String(shown.current);
      if (t < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [value]);
  return ref;
}
