/**
 * The hero's two small live things: depth that leans with the pointer (or
 * the phone's tilt where the browser offers it without asking), and the
 * visitor's own clock, ticking in the corner of the street.
 */

import { useEffect, useState, type RefObject } from 'react';

const LEAN = 0.12;

/**
 * Writes `--px` and `--py` (each -1 to 1, eased) on the element, so CSS can
 * move each layer by its own depth. Off under reduced motion.
 */
export function useParallax(target: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const node = target.current;
    if (node === null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const want = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    const step = (): void => {
      now.x += (want.x - now.x) * LEAN;
      now.y += (want.y - now.y) * LEAN;
      node.style.setProperty('--px', now.x.toFixed(3));
      node.style.setProperty('--py', now.y.toFixed(3));
      frame =
        Math.abs(want.x - now.x) + Math.abs(want.y - now.y) > 0.002
          ? window.requestAnimationFrame(step)
          : 0;
    };
    const aim = (x: number, y: number): void => {
      want.x = Math.max(-1, Math.min(1, x));
      want.y = Math.max(-1, Math.min(1, y));
      if (frame === 0) frame = window.requestAnimationFrame(step);
    };
    const pointer = (event: PointerEvent): void => {
      if (event.pointerType !== 'mouse') return;
      aim(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    };
    const tilt = (event: DeviceOrientationEvent): void => {
      if (event.gamma === null || event.beta === null) return;
      aim(event.gamma / 25, (event.beta - 45) / 25);
    };
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('deviceorientation', tilt, { passive: true });
    return () => {
      window.removeEventListener('pointermove', pointer);
      window.removeEventListener('deviceorientation', tilt);
      window.cancelAnimationFrame(frame);
    };
  }, [target]);
}

export interface Clock {
  readonly hours: string;
  readonly minutes: string;
}

function read(): Clock {
  const at = new Date();
  return {
    hours: String(at.getHours()).padStart(2, '0'),
    minutes: String(at.getMinutes()).padStart(2, '0'),
  };
}

/** The visitor's local time, to the minute. */
export function useClock(): Clock {
  const [clock, setClock] = useState(read);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(read);
    }, 5000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  return clock;
}
