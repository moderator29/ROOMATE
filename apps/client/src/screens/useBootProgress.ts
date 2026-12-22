import { useEffect, useRef, useState } from 'react';
import { t } from '@roomate/content';

export interface BootProgress {
  /** 0 to 1. Only ever moves forward. */
  readonly fraction: number;
  /** True once everything measured below has finished. */
  readonly ready: boolean;
  /** What the bar is waiting on, in player words. */
  readonly label: string;
}

export interface BootProgressOptions {
  /**
   * The shortest the boot screen stays up, in milliseconds. A bar that
   * flashes past reads as broken; this gives the wordmark its entrance.
   */
  readonly minimumMs?: number;
}

/**
 * What the boot bar actually measures, so nobody has to guess:
 *
 * 1. **Fonts.** `document.fonts.ready`, which resolves once the game's faces
 *    have loaded, because a title drawn in the fallback font is the first
 *    thing a player would notice.
 * 2. **A floor on the time**, so the bar eases rather than jumps.
 *
 * It does *not* measure the 3D: nothing on this screen asks for any, and
 * reading three.js's loading manager here put 235 KB of it in the first
 * download to count to zero. The way into the flat measures its own files
 * (`perf/worldLoad.ts`).
 */
export function useBootProgress({ minimumMs = 1500 }: BootProgressOptions = {}): BootProgress {
  const [fontsDone, setFontsDone] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const highWater = useRef(0);

  useEffect(() => {
    let live = true;
    document.fonts.ready
      .then(() => {
        if (live) setFontsDone(true);
      })
      .catch(() => {
        // A font that refuses to load must not hold the game hostage.
        if (live) setFontsDone(true);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const step = (now: number): void => {
      const since = now - start;
      setElapsed(since);
      if (since < minimumMs) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [minimumMs]);

  const timeShare = Math.min(1, elapsed / minimumMs);
  /* Without its fonts the bar stops halfway: that is the half that is real. */
  const raw = Math.min(fontsDone ? 1 : 0.5, timeShare);
  highWater.current = Math.max(highWater.current, raw);
  const fraction = highWater.current;

  const label = !fontsDone
    ? t('boot.label.fonts')
    : fraction < 1
      ? t('boot.label.nearly')
      : t('boot.label.ready');

  return { fraction, ready: fraction >= 1, label };
}
