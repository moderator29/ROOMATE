import { useEffect } from 'react';

/** Under this many pixels it is a browser bar settling, not a keyboard. */
const KEYBOARD_MIN_PX = 80;

/**
 * Holds the game still in a phone's browser.
 *
 * The on-screen keyboard is drawn over the page and the page is not told, so
 * its height goes on the root as `--keyboard` and every sheet on the bottom
 * edge stands on that. And Safari ignores `user-scalable=no`, so its pinch
 * events are refused here; the game's own pinch reads touches and is
 * unaffected. Mounted by the game only: the public site scrolls and zooms.
 */
export function useGameViewport(): void {
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const measure = (): void => {
      if (viewport === null) return;
      const covered = window.innerHeight - viewport.height - viewport.offsetTop;
      const inset = covered > KEYBOARD_MIN_PX ? Math.round(covered) : 0;
      root.style.setProperty('--keyboard', `${String(inset)}px`);
    };
    const refuse = (event: Event): void => {
      event.preventDefault();
    };
    measure();
    viewport?.addEventListener('resize', measure);
    viewport?.addEventListener('scroll', measure);
    document.addEventListener('gesturestart', refuse, { passive: false });
    return () => {
      viewport?.removeEventListener('resize', measure);
      viewport?.removeEventListener('scroll', measure);
      document.removeEventListener('gesturestart', refuse);
      root.style.removeProperty('--keyboard');
    };
  }, []);
}
