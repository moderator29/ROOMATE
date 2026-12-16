/**
 * How far down the page the reader is: whether they have left the top, and
 * the fraction of the page behind them (the gold rent meter in the bar).
 * One passive listener, read once a frame at most.
 */

import { useEffect, useState } from 'react';

export interface ScrollState {
  readonly away: boolean;
  readonly fraction: number;
}

export function useScrolled(threshold = 24): ScrollState {
  const [state, setState] = useState<ScrollState>({ away: false, fraction: 0 });
  useEffect(() => {
    let frame = 0;
    const read = (): void => {
      frame = 0;
      const top = window.scrollY;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const fraction = room <= 0 ? 0 : Math.min(1, Math.max(0, top / room));
      setState((was) => {
        const away = top > threshold;
        if (was.away === away && Math.abs(was.fraction - fraction) < 0.002) return was;
        return { away, fraction };
      });
    };
    const onScroll = (): void => {
      if (frame === 0) frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [threshold]);
  return state;
}
