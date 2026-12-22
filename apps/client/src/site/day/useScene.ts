/**
 * A pinned scene's progress, 0 to 1, as the reader scrolls through its
 * section. `paint` writes transforms and opacity straight onto elements, so
 * a scene never re-renders React while it moves. It runs only while the
 * section is on screen. When the reader asked for less motion it is called
 * once with `still`, and the stylesheet lays the scene out without the pin.
 */

import { useEffect, useRef, type RefObject } from 'react';

export function lessMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Where `value` is between `from` and `to`, held at 0 and 1, eased at both ends. */
export function span(value: number, from: number, to: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function useScene(
  section: RefObject<HTMLElement | null>,
  paint: (progress: number) => void,
  still = 1,
): void {
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const node = section.current;
    if (node === null) return;
    if (lessMotion()) {
      latest.current(still);
      return;
    }
    let frame = 0;
    let near = false;
    const step = (): void => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const room = box.height - window.innerHeight;
      latest.current(room <= 0 ? 1 : Math.min(1, Math.max(0, -box.top / room)));
    };
    const ask = (): void => {
      if (near && frame === 0) frame = window.requestAnimationFrame(step);
    };
    const watcher = new IntersectionObserver(
      ([entry]) => {
        near = entry?.isIntersecting ?? false;
        ask();
      },
      { rootMargin: '10% 0px' },
    );
    step();
    watcher.observe(node);
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      watcher.disconnect();
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
      window.cancelAnimationFrame(frame);
    };
  }, [section, still]);
}
