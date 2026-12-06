import { useEffect, useState } from 'react';

/**
 * Whether this player has asked for less motion.
 *
 * Two sources, because there are two ways to ask: the operating system's own
 * setting, and the game's own Settings toggle, which writes
 * `data-motion="reduced"` onto the html element. CSS honours both already
 * (see tokens.css and global.css); this is for the handful of places where
 * the decision has to be made in TypeScript — a count-up, a canvas tween, a
 * haptic buzz, an exit animation we would otherwise wait for.
 */
const QUERY = '(prefers-reduced-motion: reduce)';

/** The same answer outside React, for module-level code and event handlers. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.motion === 'reduced') return true;
  return window.matchMedia(QUERY).matches;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const update = (): void => {
      setReduced(prefersReducedMotion());
    };
    update();

    const list = window.matchMedia(QUERY);
    list.addEventListener('change', update);
    // The in-game toggle is an attribute, not a media query, so watch it too.
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });

    return () => {
      list.removeEventListener('change', update);
      observer.disconnect();
    };
  }, []);

  return reduced;
}
