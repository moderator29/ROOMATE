import { useEffect, useRef, useState } from 'react';
import { DefaultLoadingManager } from 'three';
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
 * 1. **Fonts.** `document.fonts.ready`, which resolves once Baloo 2 and
 *    Nunito have loaded. Worth half the bar, because a title drawn in the
 *    fallback font is the first thing a player would notice.
 * 2. **Three.js assets.** `THREE.DefaultLoadingManager`, which every drei and
 *    three loader reports to: the raccoon GLBs and their textures. Worth the
 *    other half, measured as loaded items over total items.
 * 3. **A floor on the time**, so the bar eases rather than jumps.
 *
 * It does *not* measure the JavaScript bundle — that has already run by the
 * time this hook mounts — and it does not measure anything the server does.
 * If no three asset is ever requested, half the bar is simply the fonts and
 * the floor, which is honest: there was nothing else to wait for.
 */
export function useBootProgress({ minimumMs = 1500 }: BootProgressOptions = {}): BootProgress {
  const [fontsDone, setFontsDone] = useState(false);
  const [assets, setAssets] = useState({ loaded: 0, total: 0 });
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
    const manager = DefaultLoadingManager;
    const previousProgress = manager.onProgress;
    const previousLoad = manager.onLoad;

    manager.onProgress = (url, loaded, total): void => {
      setAssets({ loaded, total });
      previousProgress?.(url, loaded, total);
    };
    manager.onLoad = (): void => {
      setAssets((current) => ({ loaded: current.total, total: current.total }));
      previousLoad?.();
    };

    return () => {
      manager.onProgress = previousProgress;
      manager.onLoad = previousLoad;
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

  const fontShare = fontsDone ? 0.5 : 0;
  const assetShare =
    assets.total === 0 ? (fontsDone ? 0.5 : 0) : 0.5 * (assets.loaded / assets.total);
  const timeShare = Math.min(1, elapsed / minimumMs);

  const raw = Math.min(fontShare + assetShare, timeShare);
  highWater.current = Math.max(highWater.current, raw);
  const fraction = highWater.current;

  const label = !fontsDone
    ? t('boot.label.fonts')
    : assets.total > 0 && assets.loaded < assets.total
      ? t('boot.label.assets')
      : fraction < 1
        ? t('boot.label.nearly')
        : t('boot.label.ready');

  return { fraction, ready: fraction >= 1, label };
}
